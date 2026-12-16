import type { ChatMessage, ChatSession } from '../types/api';
import { apiRequest, apiRequestPage } from './api';

export function listChatSessions(page = 1) { return apiRequestPage<ChatSession>(`/chat/sessions?page=${page}&page_size=20`); }
export function createChatSession() { return apiRequest<ChatSession>('/chat/sessions', { method: 'POST' }); }
export function listChatMessages(sessionId: number, page = 1) { return apiRequestPage<ChatMessage>(`/chat/sessions/${sessionId}/messages?page=${page}&page_size=100`); }
export function sendChatMessage(sessionId: number, text: string, language: string) { return apiRequest<ChatMessage>(`/chat/sessions/${sessionId}/messages`, { method: 'POST', body: JSON.stringify({ text, language }) }); }
