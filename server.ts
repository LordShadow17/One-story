import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import http from "http";
import { WebSocketServer, WebSocket } from "ws";
import { GoogleGenAI } from "@google/genai";
import { Client, GatewayIntentBits, EmbedBuilder, TextChannel, Message } from "discord.js";

const app = express();
const server = http.createServer(app);
const wss = new WebSocketServer({ server, path: "/ws" });
const PORT = 3000;

let ai: GoogleGenAI | null = null;
if (process.env.GEMINI_API_KEY) {
  ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      }
    }
  });
}

const discordClient = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
  ]
});

let liveStoryMessage: Message | null = null;
let discordChannel: TextChannel | null = null;

discordClient.on('ready', async () => {
    console.log(`Discord bot logged in as ${discordClient.user?.tag}!`);
    const channelId = process.env.DISCORD_CHANNEL_ID;
    if (channelId) {
        try {
            discordChannel = await discordClient.channels.fetch(channelId) as TextChannel;
            if (discordChannel) {
                const embed = new EmbedBuilder()
                    .setTitle(`📖 Chapter ${chapterCount}`)
                    .setDescription(story.length > 0 ? story.join(" ") : "Once upon a time...")
                    .setColor(0x0099ff)
                    .setFooter({ text: `${story.length} / ${CHAPTER_WORD_LIMIT} words`});
                liveStoryMessage = await discordChannel.send({ embeds: [embed] });
            }
        } catch (e) {
            console.error("Failed to fetch Discord channel. Make sure the bot is in the server and the ID is correct.", e);
        }
    }
});

async function updateLiveStoryEmbed() {
    if (!liveStoryMessage) return;
    const embed = new EmbedBuilder()
        .setTitle(`📖 Chapter ${chapterCount}`)
        .setDescription(story.length > 0 ? story.join(" ") : "Once upon a time...")
        .setColor(0x0099ff)
        .setFooter({ text: `${story.length} / ${CHAPTER_WORD_LIMIT} words`});
    try {
        await liveStoryMessage.edit({ embeds: [embed] });
    } catch (e) {
        console.error("Failed to edit Discord message", e);
    }
}

app.use(express.json());

// Game State
interface UserStats {
  username: string;
  wordsContributed: number;
  sentenceEnders: number;
  vocabularyScore: number;
  items: {
    skip: number;
    reverse: number;
    punctuation: number;
  };
}

let story: string[] = [];
let lastAuthor: string | null = null;
let archives: { chapter: number; text: string; coverColor: string; title?: string; coverImage?: string; isLoading?: boolean }[] = [];
let leaderboard: Record<string, UserStats> = {};
let chapterCount = 1;
const CHAPTER_WORD_LIMIT = 50;

function broadcastState() {
  const state = {
    type: "STATE_UPDATE",
    payload: {
      story,
      lastAuthor,
      archives,
      leaderboard,
      chapterCount,
    },
  };
  const message = JSON.stringify(state);
  wss.clients.forEach((client) => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(message);
    }
  });
  updateLiveStoryEmbed();
}

function broadcastEvent(eventMessage: string) {
    const state = {
        type: "EVENT",
        payload: eventMessage
    };
    const message = JSON.stringify(state);
    wss.clients.forEach((client) => {
      if (client.readyState === WebSocket.OPEN) {
        client.send(message);
      }
    });
    if (discordChannel) {
       discordChannel.send(`*${eventMessage}*`).then(msg => setTimeout(() => msg.delete().catch(() => {}), 5000)).catch(() => {});
    }
}

async function generateChapterMetadata(chapterIndex: number, text: string) {
    if (!ai) return;

    try {
        // Generate Title
        const titleResponse = await ai.models.generateContent({
            model: "gemini-3.5-flash",
            contents: `Generate a short, catchy, and creative title (maximum 5 words) for this story chapter: "${text}". Only return the title itself, without quotes or extra text.`,
        });
        const title = titleResponse.text?.trim().replace(/^"|"$/g, '');

        // Generate Cover Image Prompt based on story
        const promptResponse = await ai.models.generateContent({
            model: "gemini-3.5-flash",
            contents: `Describe a beautiful, rich, and professional book cover illustration for a story with the following text: "${text}". The description should be a direct prompt for an image generation model, focusing on the visual elements, mood, and style. Keep it under 50 words.`,
        });
        const imagePrompt = promptResponse.text?.trim();

        // Generate Image
        const imageResponse = await ai.models.generateContent({
            model: 'gemini-3.1-flash-lite-image',
            contents: {
                parts: [{ text: imagePrompt || "A beautiful, abstract book cover design" }]
            },
            config: {
                imageConfig: { aspectRatio: "3:4", imageSize: "1K" }
            }
        });
        
        let coverImage = "";
        for (const part of imageResponse.candidates?.[0]?.content?.parts || []) {
            if (part.inlineData) {
                coverImage = `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
                break;
            }
        }

        // Update archive
        if (archives[chapterIndex]) {
            archives[chapterIndex].title = title;
            if (coverImage) {
                archives[chapterIndex].coverImage = coverImage;
            }
            archives[chapterIndex].isLoading = false;
            broadcastState();
        }

    } catch (e) {
        console.error("Error generating chapter metadata", e);
        if (archives[chapterIndex]) {
            archives[chapterIndex].isLoading = false;
            broadcastState();
        }
    }
}

function checkChapterComplete() {
  if (story.length >= CHAPTER_WORD_LIMIT) {
    // Finish chapter
    const fullText = story.join(" ");
    const colors = ["bg-amber-800", "bg-blue-900", "bg-emerald-800", "bg-purple-900", "bg-rose-900"];
    const coverColor = colors[(chapterCount - 1) % colors.length];
    
    archives.push({
      chapter: chapterCount,
      text: fullText,
      coverColor,
      title: `Chapter ${chapterCount}`,
      isLoading: !!ai
    });
    
    const archiveIndex = archives.length - 1;
    
    // Fire and forget metadata generation
    generateChapterMetadata(archiveIndex, fullText);
    
    story = [];
    lastAuthor = null;
    chapterCount++;
    broadcastEvent(`Chapter ${chapterCount - 1} finished! Welcome to Chapter ${chapterCount}.`);
  }
}

wss.on("connection", (ws) => {
  ws.send(
    JSON.stringify({
      type: "STATE_UPDATE",
      payload: { story, lastAuthor, archives, leaderboard, chapterCount },
    })
  );

  ws.on("message", (data) => {
    try {
      const message = JSON.parse(data.toString());
      if (message.type === "JOIN") {
        const { userId, username } = message.payload;
        if (!leaderboard[userId]) {
          leaderboard[userId] = {
            username,
            wordsContributed: 0,
            sentenceEnders: 0,
            vocabularyScore: 0,
            items: { skip: 1, reverse: 1, punctuation: 1 },
          };
        } else {
            leaderboard[userId].username = username; // Update username just in case
        }
        broadcastState();
      } else if (message.type === "ADD_WORD") {
        const { userId, word } = message.payload;
        
        if (!leaderboard[userId]) return;

        const trimmedWord = word.trim();
        const words = trimmedWord.split(/\s+/);
        
        if (words.length > 1) {
          ws.send(JSON.stringify({ type: "ERROR", payload: "Only one word at a time!" }));
          return;
        }
        
        if (userId === lastAuthor) {
          ws.send(JSON.stringify({ type: "ERROR", payload: "Wait for someone else to type!" }));
          return;
        }
        
        if (trimmedWord.length === 0) return;

        // Process word
        story.push(trimmedWord);
        lastAuthor = userId;
        
        // Update stats
        const userStats = leaderboard[userId];
        userStats.wordsContributed++;
        
        // Check for sentence enders (. ! ?)
        if (/[.!?]$/.test(trimmedWord)) {
            userStats.sentenceEnders++;
        }
        
        // Vocabulary score (simple metric: longer words give more points)
        const cleanWord = trimmedWord.replace(/[.,!?]/g, "");
        if (cleanWord.length > 5) userStats.vocabularyScore += 2;
        else if (cleanWord.length > 3) userStats.vocabularyScore += 1;
        
        checkChapterComplete();
        broadcastState();
      } else if (message.type === "USE_ITEM") {
          const { userId, item, extraParams } = message.payload;
          if (!leaderboard[userId]) return;
          
          const userStats = leaderboard[userId];
          if (userStats.items[item as keyof typeof userStats.items] <= 0) {
              ws.send(JSON.stringify({ type: "ERROR", payload: "You don't have any of those items left!" }));
              return;
          }
          
          if (item === "skip") {
              userStats.items.skip--;
              story.push("...");
              lastAuthor = null; // Reset author so anyone can go
              broadcastEvent(`${userStats.username} used a SKIP card!`);
              checkChapterComplete();
              broadcastState();
          } else if (item === "reverse") {
              userStats.items.reverse--;
              lastAuthor = null; // Allows the last person to type again
              broadcastEvent(`${userStats.username} used a REVERSE card! Anyone can type next!`);
              broadcastState();
          } else if (item === "punctuation") {
              userStats.items.punctuation--;
              if (story.length > 0) {
                  const mark = extraParams?.mark || ".";
                  story[story.length - 1] += mark;
                  userStats.sentenceEnders++;
                  broadcastEvent(`${userStats.username} used a PUNCTUATION card!`);
                  checkChapterComplete();
                  broadcastState();
              }
          }
      }
    } catch (e) {
      console.error("Invalid message format", e);
    }
  });
});

discordClient.on('messageCreate', async (message) => {
    if (message.channelId !== process.env.DISCORD_CHANNEL_ID) return;
    if (message.author.bot) return;

    // Ignore the message if it's identical to the live story embed, or other setup things
    const words = message.content.trim().split(/\s+/);
    if (words.length === 0) return;

    const userId = message.author.id;
    const username = message.author.username;

    // Ensure user exists in leaderboard
    if (!leaderboard[userId]) {
        leaderboard[userId] = {
            username,
            wordsContributed: 0,
            sentenceEnders: 0,
            vocabularyScore: 0,
            items: { skip: 1, reverse: 1, punctuation: 1 },
        };
    } else {
        leaderboard[userId].username = username;
    }

    // Check for items/commands
    if (words[0].startsWith('!')) {
        const cmd = words[0].substring(1).toLowerCase();
        const userStats = leaderboard[userId];
        
        if (cmd === 'skip' && userStats.items.skip > 0) {
            userStats.items.skip--;
            story.push("...");
            lastAuthor = null; // Reset author so anyone can go
            broadcastEvent(`${userStats.username} used a SKIP card!`);
            checkChapterComplete();
            broadcastState();
        } else if (cmd === 'reverse' && userStats.items.reverse > 0) {
            userStats.items.reverse--;
            lastAuthor = null;
            broadcastEvent(`${userStats.username} used a REVERSE card! Anyone can type next!`);
            broadcastState();
        } else if (cmd === 'punctuation' && userStats.items.punctuation > 0 && story.length > 0) {
            userStats.items.punctuation--;
            const mark = words[1] || ".";
            story[story.length - 1] += mark;
            userStats.sentenceEnders++;
            broadcastEvent(`${userStats.username} used a PUNCTUATION card!`);
            checkChapterComplete();
            broadcastState();
        } else if (['skip', 'reverse', 'punctuation'].includes(cmd)) {
             const warning = await message.channel.send(`You don't have any of those items left, <@${userId}>!`);
             setTimeout(() => warning.delete().catch(() => {}), 3000);
        }
        await message.delete().catch(() => {});
        return;
    }

    // Rule 1: Only 1 word
    if (words.length > 1) {
        await message.delete().catch(() => {});
        const warning = await message.channel.send(`Please only send ONE word, <@${userId}>!`);
        setTimeout(() => warning.delete().catch(() => {}), 3000);
        return;
    }

    // Rule 2: No double typing
    if (userId === lastAuthor) {
        await message.delete().catch(() => {});
        const warning = await message.channel.send(`Wait for someone else to type, <@${userId}>!`);
        setTimeout(() => warning.delete().catch(() => {}), 3000);
        return;
    }

    const trimmedWord = words[0];

    // Process word
    story.push(trimmedWord);
    lastAuthor = userId;
    
    // Update stats
    const userStats = leaderboard[userId];
    userStats.wordsContributed++;
    
    // Check for sentence enders (. ! ?)
    if (/[.!?]$/.test(trimmedWord)) {
        userStats.sentenceEnders++;
    }
    
    // Vocabulary score
    const cleanWord = trimmedWord.replace(/[.,!?]/g, "");
    if (cleanWord.length > 5) userStats.vocabularyScore += 2;
    else if (cleanWord.length > 3) userStats.vocabularyScore += 1;
    
    await message.delete().catch(() => {});
    
    checkChapterComplete();
    broadcastState();
    // broadcastState calls updateLiveStoryEmbed already
});

async function startServer() {
  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: { server } },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  server.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
if (process.env.DISCORD_TOKEN) {
    discordClient.login(process.env.DISCORD_TOKEN).catch(e => console.error("Discord login failed", e));
}
