import { contextBridge, ipcRenderer } from 'electron';

const electronAPI = {
  isElectron: true,
  platform: process.platform,
  appVersion: '1.0.0',
  db: {
    listUsers: () => ipcRenderer.invoke('db:listUsers'),
    createUser: (input: unknown) => ipcRenderer.invoke('db:createUser', input),
    updateUser: (userId: string, patch: unknown) =>
      ipcRenderer.invoke('db:updateUser', userId, patch),
    deleteUser: (userId: string) => ipcRenderer.invoke('db:deleteUser', userId),
    getUserSettings: (userId: string) => ipcRenderer.invoke('db:getUserSettings', userId),
    updateUserSettings: (userId: string, patch: unknown) =>
      ipcRenderer.invoke('db:updateUserSettings', userId, patch),
    listLessonProgress: (userId: string) =>
      ipcRenderer.invoke('db:listLessonProgress', userId),
    saveLessonAttempt: (input: unknown) => ipcRenderer.invoke('db:saveLessonAttempt', input),
    recordPracticeSession: (input: unknown) =>
      ipcRenderer.invoke('db:recordPracticeSession', input),
    listPracticeSessions: (userId: string) =>
      ipcRenderer.invoke('db:listPracticeSessions', userId),
    saveTypingTest: (input: unknown) => ipcRenderer.invoke('db:saveTypingTest', input),
    listTypingTests: (userId: string) => ipcRenderer.invoke('db:listTypingTests', userId),
    listTypingErrors: (userId: string, languageId?: string) =>
      ipcRenderer.invoke('db:listTypingErrors', userId, languageId),
    saveGameScore: (input: unknown) => ipcRenderer.invoke('db:saveGameScore', input),
    listGameScores: (userId: string) => ipcRenderer.invoke('db:listGameScores', userId),
    listAchievements: (userId: string) => ipcRenderer.invoke('db:listAchievements', userId),
    listCertificates: (userId: string) => ipcRenderer.invoke('db:listCertificates', userId),
    issueCertificate: (input: unknown) => ipcRenderer.invoke('db:issueCertificate', input),
    getDashboardSummary: (userId: string) =>
      ipcRenderer.invoke('db:getDashboardSummary', userId),
    exportBackup: () => ipcRenderer.invoke('db:exportBackup'),
    restoreBackup: (payload: unknown) => ipcRenderer.invoke('db:restoreBackup', payload),
    resetUserProgress: (userId: string) => ipcRenderer.invoke('db:resetUserProgress', userId),
  },
};

contextBridge.exposeInMainWorld('electronAPI', electronAPI);
