import { useState, useEffect, useCallback, useRef } from 'react';
import { GameState } from '../types';

export function useGameWebSocket(userId: string | null, username: string | null) {
  const [gameState, setGameState] = useState<GameState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [event, setEvent] = useState<string | null>(null);
  const wsRef = useRef<WebSocket | null>(null);

  useEffect(() => {
    // In preview environments, protocol and host come from the window
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const host = window.location.host;
    const ws = new WebSocket(`${protocol}//${host}/ws`);
    wsRef.current = ws;

    ws.onopen = () => {
      if (userId && username) {
        ws.send(JSON.stringify({
          type: 'JOIN',
          payload: { userId, username }
        }));
      }
    };

    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        if (data.type === 'STATE_UPDATE') {
          setGameState(data.payload);
        } else if (data.type === 'ERROR') {
          setError(data.payload);
          setTimeout(() => setError(null), 3000);
        } else if (data.type === 'EVENT') {
          setEvent(data.payload);
          setTimeout(() => setEvent(null), 5000);
        }
      } catch (e) {
        console.error("Failed to parse message", e);
      }
    };

    ws.onclose = () => {
      console.log('WebSocket disconnected');
    };

    return () => {
      if (ws.readyState === WebSocket.OPEN) {
        ws.close();
      }
    };
  }, [userId, username]);

  const sendWord = useCallback((word: string) => {
    if (wsRef.current?.readyState === WebSocket.OPEN && userId) {
      wsRef.current.send(JSON.stringify({
        type: 'ADD_WORD',
        payload: { userId, word }
      }));
    }
  }, [userId]);

  const useItem = useCallback((item: string, extraParams?: any) => {
    if (wsRef.current?.readyState === WebSocket.OPEN && userId) {
      wsRef.current.send(JSON.stringify({
        type: 'USE_ITEM',
        payload: { userId, item, extraParams }
      }));
    }
  }, [userId]);

  return { gameState, sendWord, useItem, error, event };
}
