import React, { createContext, useContext, useState, useEffect } from 'react';
import { useSocket } from './SocketContext';
import api from '../services/api';

const SessionContext = createContext();

export const useSession = () => {
  const context = useContext(SessionContext);
  if (!context) {
    throw new Error('useSession must be used within SessionProvider');
  }
  return context;
};

export const SessionProvider = ({ children }) => {
  const [session, setSession] = useState(null);
  const [participant, setParticipant] = useState(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const { socket, joinSession } = useSocket();

  useEffect(() => {
    if (socket && session && session.id) {
      joinSession(session.id);
      
      socket.on('session-updated', (updatedSession) => {
        if (updatedSession && updatedSession.id === session.id) {
          setSession(prev => ({ ...prev, ...updatedSession }));
        }
      });

      socket.on('whiskey-state-changed', (whiskey) => {
        if (whiskey && whiskey.id) {
          setSession(prev => ({
            ...prev,
            whiskeys: (prev.whiskeys || []).map(w => 
              w.id === whiskey.id ? whiskey : w
            ),
            activeWhiskey: whiskey.state !== 'completed' && 
              whiskey.state !== 'pending' ? whiskey : prev.activeWhiskey
          }));
        }
      });

      socket.on('whiskey-added', (whiskey) => {
        if (whiskey) {
          setSession(prev => ({
            ...prev,
            whiskeys: [...(prev.whiskeys || []), whiskey]
          }));
        }
      });

      socket.on('participant-joined', (newParticipant) => {
        if (newParticipant) {
          setSession(prev => ({
            ...prev,
            participants: [...(prev.participants || []), newParticipant]
          }));
        }
      });

      return () => {
        socket.off('session-updated');
        socket.off('whiskey-state-changed');
        socket.off('whiskey-added');
        socket.off('participant-joined');
      };
    }
  }, [socket, session, joinSession]);

  const loadActiveSession = async () => {
    try {
      const data = await api.getActiveSession();
      if (data && data.session) {
        setSession(data.session);
        return data.session;
      }
      return null;
    } catch (error) {
      console.error('Error loading session:', error);
      // Don't throw, just return null for no active session
      return null;
    }
  };

  const createSession = async (createdBy, name) => {
    try {
      const data = await api.createSession(createdBy, name);
      setSession(data.session);
      setIsAdmin(true);
      return data.session;
    } catch (error) {
      console.error('Error creating session:', error);
      throw error;
    }
  };

  const joinAsParticipant = async (sessionId, displayName) => {
    try {
      const data = await api.joinSession(sessionId, displayName);
      setParticipant(data.participant);
      await loadActiveSession();
      return data.participant;
    } catch (error) {
      console.error('Error joining session:', error);
      throw error;
    }
  };

  const refreshSession = async () => {
    if (session) {
      const data = await api.getSession(session.id);
      if (data.session) {
        setSession(data.session);
      }
    }
  };

  return (
    <SessionContext.Provider
      value={{
        session,
        participant,
        isAdmin,
        setSession,
        setParticipant,
        setIsAdmin,
        loadActiveSession,
        createSession,
        joinAsParticipant,
        refreshSession,
      }}
    >
      {children}
    </SessionContext.Provider>
  );
};
