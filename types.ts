
export enum Role {
  GVCN = 'GVCN',
  LEADER = 'LEADER'
}

export enum RuleType {
  BONUS = 'BONUS',
  PENALTY = 'PENALTY'
}

export interface User {
  username: string;
  password?: string; // Trong thực tế nên hash, ở đây demo lưu plain text hoặc base64
  name: string;
  role: Role;
  managedGroupId?: number; // Chỉ dành cho LEADER
}

export interface Student {
  id: string;
  name: string;
  groupId: number;
  gender: 'Nam' | 'Nữ';
}

export interface Group {
  id: number;
  name: string;
}

export interface Rule {
  id: string;
  code: string;
  category: string;
  description: string;
  points: number;
  type: RuleType;
}

export interface Log {
  id: string;
  studentId: string;
  ruleId: string;
  ruleDescription: string;
  pointsChanged: number;
  timestamp: number;
  date: string; // YYYY-MM-DD
  week: number;
  recordedBy: string; // "Tổ trưởng 1" or "GVCN"
}

export interface WeeklyStats {
  studentId: string;
  totalScore: number;
  rank: string;
}

export interface AppState {
  currentWeek: number;
  isLocked: boolean;
  currentUser: User | null; // null nếu chưa login
}
