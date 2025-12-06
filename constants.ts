
import { Group, Rule, RuleType, Student, User, Role } from './types';

export const GROUPS: Group[] = [
  { id: 1, name: 'Tổ 1' },
  { id: 2, name: 'Tổ 2' },
  { id: 3, name: 'Tổ 3' },
  { id: 4, name: 'Tổ 4' },
];

// Tài khoản mặc định hệ thống
export const INITIAL_USERS: User[] = [
  { username: 'gvcn', password: '123', name: 'Cô Giáo Chủ Nhiệm', role: Role.GVCN },
  { username: 'to1', password: '123', name: 'Tổ trưởng Tổ 1', role: Role.LEADER, managedGroupId: 1 },
  { username: 'to2', password: '123', name: 'Tổ trưởng Tổ 2', role: Role.LEADER, managedGroupId: 2 },
  { username: 'to3', password: '123', name: 'Tổ trưởng Tổ 3', role: Role.LEADER, managedGroupId: 3 },
  { username: 'to4', password: '123', name: 'Tổ trưởng Tổ 4', role: Role.LEADER, managedGroupId: 4 },
];

export const RULES: Rule[] = [
  // Chuyên cần
  { id: 'cc_1', code: 'CC01', category: 'Chuyên cần', description: 'Đi học trễ', points: -2, type: RuleType.PENALTY },
  { id: 'cc_2', code: 'CC02', category: 'Chuyên cần', description: 'Nghỉ học không phép', points: -5, type: RuleType.PENALTY },
  { id: 'cc_3', code: 'CC03', category: 'Chuyên cần', description: 'Quên sách vở/dụng cụ', points: -2, type: RuleType.PENALTY },
  
  // Nề nếp
  { id: 'nn_1', code: 'NN01', category: 'Nề nếp', description: 'Nói chuyện riêng', points: -2, type: RuleType.PENALTY },
  { id: 'nn_2', code: 'NN02', category: 'Nề nếp', description: 'Đồng phục sai quy định', points: -2, type: RuleType.PENALTY },
  { id: 'nn_3', code: 'NN03', category: 'Nề nếp', description: 'Lễ phép, chào hỏi to', points: 2, type: RuleType.BONUS },
  
  // Học tập
  { id: 'ht_1', code: 'HT01', category: 'Học tập', description: 'Phát biểu xây dựng bài', points: 2, type: RuleType.BONUS },
  { id: 'ht_2', code: 'HT02', category: 'Học tập', description: 'Điểm kiểm tra miệng tốt (9-10)', points: 5, type: RuleType.BONUS },
  { id: 'ht_3', code: 'HT03', category: 'Học tập', description: 'Không thuộc bài cũ', points: -5, type: RuleType.PENALTY },

  // Vệ sinh
  { id: 'vs_1', code: 'VS01', category: 'Vệ sinh', description: 'Trực nhật bẩn/Muộn', points: -5, type: RuleType.PENALTY },
  { id: 'vs_2', code: 'VS02', category: 'Vệ sinh', description: 'Nhặt rác, giữ vệ sinh chung', points: 2, type: RuleType.BONUS },
];

// Generate Mock Students
export const MOCK_STUDENTS: Student[] = [];
const firstNames = ['An', 'Bình', 'Chi', 'Dũng', 'Giang', 'Hân', 'Khánh', 'Lan', 'Minh', 'Nam', 'Oanh', 'Phúc'];
const lastNames = ['Nguyễn', 'Trần', 'Lê', 'Phạm', 'Hoàng', 'Huỳnh', 'Phan', 'Vũ', 'Đặng', 'Bùi'];

let studentIdCounter = 1;
for (let g = 1; g <= 4; g++) {
  for (let i = 0; i < 12; i++) {
    const fn = firstNames[Math.floor(Math.random() * firstNames.length)];
    const ln = lastNames[Math.floor(Math.random() * lastNames.length)];
    MOCK_STUDENTS.push({
      id: `hs_${studentIdCounter++}`,
      name: `${ln} ${fn}`,
      groupId: g,
      gender: Math.random() > 0.5 ? 'Nam' : 'Nữ',
    });
  }
}
