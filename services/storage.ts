
import { Log, Student, User } from '../types';
import { MOCK_STUDENTS, INITIAL_USERS } from '../constants';

const LOGS_KEY = 'thidua_logs';
const STUDENTS_KEY = 'thidua_students';
const USERS_KEY = 'thidua_users';
const AUTH_KEY = 'thidua_current_user';

export const StorageService = {
  init: () => {
    if (!localStorage.getItem(STUDENTS_KEY)) {
      localStorage.setItem(STUDENTS_KEY, JSON.stringify(MOCK_STUDENTS));
    }
    if (!localStorage.getItem(LOGS_KEY)) {
      localStorage.setItem(LOGS_KEY, JSON.stringify([]));
    }
    if (!localStorage.getItem(USERS_KEY)) {
      localStorage.setItem(USERS_KEY, JSON.stringify(INITIAL_USERS));
    }
  },

  // --- Auth ---
  login: (username: string, password: string): User | null => {
    const usersStr = localStorage.getItem(USERS_KEY);
    const users: User[] = usersStr ? JSON.parse(usersStr) : INITIAL_USERS;
    
    const user = users.find(u => u.username === username && u.password === password);
    if (user) {
      // Don't store password in session
      const safeUser = { ...user };
      delete safeUser.password;
      localStorage.setItem(AUTH_KEY, JSON.stringify(safeUser));
      return safeUser;
    }
    return null;
  },

  logout: () => {
    localStorage.removeItem(AUTH_KEY);
    window.location.reload();
  },

  getCurrentUser: (): User | null => {
    const data = localStorage.getItem(AUTH_KEY);
    return data ? JSON.parse(data) : null;
  },

  // --- User Management ---
  getUsers: (): User[] => {
    const data = localStorage.getItem(USERS_KEY);
    return data ? JSON.parse(data) : INITIAL_USERS;
  },

  addUser: (user: User) => {
    const users = StorageService.getUsers();
    if (users.some(u => u.username === user.username)) {
      throw new Error('Tên đăng nhập đã tồn tại');
    }
    users.push(user);
    localStorage.setItem(USERS_KEY, JSON.stringify(users));
  },

  updateUser: (originalUsername: string, updatedUser: User) => {
    const users = StorageService.getUsers();
    const index = users.findIndex(u => u.username === originalUsername);
    
    if (index === -1) throw new Error('Không tìm thấy người dùng');

    // Check if new username conflicts with others (excluding self)
    if (updatedUser.username !== originalUsername && users.some(u => u.username === updatedUser.username)) {
      throw new Error('Tên đăng nhập mới đã tồn tại');
    }

    // If password is empty string/undefined during update, keep the old one
    if (!updatedUser.password) {
        updatedUser.password = users[index].password;
    }

    users[index] = updatedUser;
    localStorage.setItem(USERS_KEY, JSON.stringify(users));
  },

  deleteUser: (username: string) => {
    let users = StorageService.getUsers();
    users = users.filter(u => u.username !== username);
    localStorage.setItem(USERS_KEY, JSON.stringify(users));
  },

  // --- Students ---
  getStudents: (): Student[] => {
    const data = localStorage.getItem(STUDENTS_KEY);
    return data ? JSON.parse(data) : MOCK_STUDENTS;
  },

  updateStudent: (updatedStudent: Student) => {
    const students = StorageService.getStudents();
    const index = students.findIndex(s => s.id === updatedStudent.id);
    if (index !== -1) {
      students[index] = updatedStudent;
      localStorage.setItem(STUDENTS_KEY, JSON.stringify(students));
    }
  },

  saveStudents: (newStudents: Student[]) => {
    localStorage.setItem(STUDENTS_KEY, JSON.stringify(newStudents));
  },

  // --- CSV Helpers ---
  generateStudentCSV: (students: Student[]): string => {
    // UTF-8 BOM for Excel
    const BOM = "\uFEFF";
    const header = "ID,Họ tên,Tổ,Giới tính\n";
    const rows = students.map(s => `${s.id},"${s.name}",${s.groupId},${s.gender}`).join("\n");
    return BOM + header + rows;
  },

  parseStudentCSV: (csvText: string): Student[] => {
    const lines = csvText.trim().split(/\r\n|\n/);
    if (lines.length < 2) throw new Error("File không có dữ liệu");

    // Skip header (line 0)
    const result: Student[] = [];
    
    // Check header roughly
    const header = lines[0].toLowerCase();
    if (!header.includes('tên') || !header.includes('tổ')) {
      throw new Error("File sai định dạng. Cần có cột: Họ tên, Tổ, Giới tính");
    }

    // Process rows
    for (let i = 1; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line) continue;

      // Handle quotes if Excel wraps in quotes (Simple regex split or just comma split for MVP)
      // MVP: Assume simple CSV without internal commas in names
      const parts = line.split(',');
      
      // Expected: ID(optional), Name, Group, Gender
      // Excel save often is: Name, Group, Gender if created manually
      // Let's try to detect columns based on content
      
      // Flexible parsing:
      // Case 1: ID, Name, Group, Gender (Export format)
      // Case 2: Name, Group, Gender (User created format)
      
      let name, group, gender, id;
      
      if (parts.length >= 4) {
         id = parts[0];
         name = parts[1].replace(/"/g, '');
         group = parseInt(parts[2]);
         gender = parts[3];
      } else if (parts.length >= 3) {
         id = `hs_${Date.now()}_${i}`;
         name = parts[0].replace(/"/g, '');
         group = parseInt(parts[1]);
         gender = parts[2] || 'Nam';
      } else {
        continue;
      }
      
      if (!name || isNaN(group)) continue;

      result.push({
        id: id || `hs_${Date.now()}_${i}`,
        name: name.trim(),
        groupId: group,
        gender: (gender?.trim().toLowerCase() === 'nữ' || gender?.trim().toLowerCase() === 'female') ? 'Nữ' : 'Nam'
      });
    }

    return result;
  },

  // --- Logs ---
  getLogs: (): Log[] => {
    const data = localStorage.getItem(LOGS_KEY);
    return data ? JSON.parse(data) : [];
  },

  addLog: (log: Log) => {
    const logs = StorageService.getLogs();
    logs.unshift(log); // Add to beginning
    localStorage.setItem(LOGS_KEY, JSON.stringify(logs));
  },

  deleteLog: (logId: string) => {
    const logs = StorageService.getLogs();
    const newLogs = logs.filter(l => l.id !== logId);
    localStorage.setItem(LOGS_KEY, JSON.stringify(newLogs));
  },

  // Calculate score for a student in a specific week
  // Base score is 100 per week
  calculateStudentScore: (studentId: string, week: number): number => {
    const logs = StorageService.getLogs();
    const studentLogs = logs.filter(l => l.studentId === studentId && l.week === week);
    const changes = studentLogs.reduce((sum, log) => sum + log.pointsChanged, 0);
    return 100 + changes;
  },

  calculateGroupAverage: (groupId: number, week: number): number => {
    const students = StorageService.getStudents().filter(s => s.groupId === groupId);
    if (students.length === 0) return 0;
    
    let totalScore = 0;
    students.forEach(s => {
      totalScore += StorageService.calculateStudentScore(s.id, week);
    });
    
    return parseFloat((totalScore / students.length).toFixed(1));
  },

  resetData: () => {
    localStorage.removeItem(LOGS_KEY);
    localStorage.removeItem(STUDENTS_KEY);
    localStorage.removeItem(USERS_KEY);
    localStorage.removeItem(AUTH_KEY);
    window.location.reload();
  }
};
