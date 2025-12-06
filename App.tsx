
import React, { useEffect, useState, useMemo, useRef } from 'react';
import { AppState, Role, Student, Group, Log, Rule, RuleType, User } from './types';
import { GROUPS } from './constants';
import { StorageService } from './services/storage';
import { Icons } from './components/Icons';
import { ScoreModal } from './components/ScoreModal';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell, CartesianGrid } from 'recharts';

// --- Helper: Date & Week Calculation ---
const getSchoolWeekInfo = () => {
  const today = new Date();
  
  // Calculate Monday of current week
  // VN School week: Monday to Sunday (to allow grading on Sunday)
  const day = today.getDay(); // 0 is Sunday
  
  // If today is Sunday (0), we go back 6 days to get Monday.
  // If today is Mon (1) -> Sat (6), we subtract (day - 1).
  const diffToMonday = day === 0 ? -6 : 1 - day;
  
  const monday = new Date(today);
  monday.setDate(today.getDate() + diffToMonday);
  
  // Calculate Sunday (End of week) - Requests Mon to Sun
  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);

  const formatDate = (d: Date) => `${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear()}`;
  const dateRange = `(${formatDate(monday)} đến ${formatDate(sunday)})`;

  // Calculate Week Number based on Sept 5th anchor
  let startYear = today.getFullYear();
  if (today.getMonth() < 7) { // Jan-July, school started prev year
      startYear--; 
  }
  const startSem = new Date(startYear, 8, 5); // Sept 5
  
  // Find Monday of the week containing Sept 5
  const startDay = startSem.getDay();
  // If Sept 5 is Sunday, start week is previous Monday. 
  // Standard logic: Week 1 contains Sept 5.
  const startDiff = startDay === 0 ? -6 : 1 - startDay;
  const startMonday = new Date(startSem);
  startMonday.setDate(startSem.getDate() + startDiff);

  const msPerDay = 24 * 60 * 60 * 1000;
  let weekNum = 1;
  
  // Reset hours to avoid daylight saving issues affecting day math
  monday.setHours(0,0,0,0);
  startMonday.setHours(0,0,0,0);

  if (monday.getTime() >= startMonday.getTime()) {
      weekNum = Math.floor((monday.getTime() - startMonday.getTime()) / (7 * msPerDay)) + 1;
  }
  
  return { weekNum, dateRange };
};

// --- Login Component ---

const LoginScreen = ({ onLogin }: { onLogin: (u: User) => void }) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const user = StorageService.login(username, password);
    if (user) {
      onLogin(user);
    } else {
      setError('Tên đăng nhập hoặc mật khẩu không đúng');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary to-[#425a50] p-4">
      <div className="bg-white rounded-3xl shadow-2xl p-8 w-full max-w-md animate-fade-in border-4 border-peach/50">
        <div className="text-center mb-8">
          <div className="bg-mint/30 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-4 ring-4 ring-white shadow-lg">
            <Icons.Trophy size={40} className="text-primary" />
          </div>
          <h1 className="text-2xl font-bold text-gray-800">Đăng Nhập Hệ Thống</h1>
          <p className="text-gray-500 text-sm mt-2">THI ĐUA HẰNG TUẦN - LỚP TÔI</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1.5">Tên đăng nhập</label>
            <div className="relative group">
              <Icons.User className="absolute left-3 top-3 text-gray-400 group-focus-within:text-primary transition-colors" size={18} />
              <input 
                type="text" 
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition-all bg-gray-50 focus:bg-white"
                placeholder="Ví dụ: gvcn, to1..."
                autoFocus
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1.5">Mật khẩu</label>
            <div className="relative group">
              <Icons.Key className="absolute left-3 top-3 text-gray-400 group-focus-within:text-primary transition-colors" size={18} />
              <input 
                type="password" 
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition-all bg-gray-50 focus:bg-white"
                placeholder="••••••"
              />
            </div>
          </div>

          {error && (
            <div className="text-rose text-sm flex items-center gap-2 bg-rose/10 p-3 rounded-xl border border-rose/20">
              <Icons.Alert size={14} /> {error}
            </div>
          )}

          <button 
            type="submit" 
            className="w-full bg-primary hover:bg-[#4a6359] text-white font-bold py-3 rounded-xl transition-all shadow-lg hover:shadow-xl transform active:scale-95 flex items-center justify-center gap-2"
          >
            <Icons.LogIn size={18} />
            Đăng Nhập
          </button>
        </form>

        <div className="mt-8 pt-6 border-t border-gray-100">
           <p className="text-xs text-center text-gray-500 bg-gray-50 p-3 rounded-lg">
             <span className="font-semibold block mb-1">Tài khoản mặc định:</span>
             GVCN: <b>gvcn</b> / 123 &mdash; Tổ trưởng: <b>to1</b> / 123
           </p>
        </div>
      </div>
    </div>
  );
};

// --- User Management Components ---

const UserModal = ({ isOpen, onClose, user, onSave }: { isOpen: boolean, onClose: () => void, user?: User | null, onSave: () => void }) => {
  const [formData, setFormData] = useState<Partial<User>>({
    name: '', username: '', password: '', role: Role.LEADER, managedGroupId: 1
  });
  const [error, setError] = useState('');

  useEffect(() => {
    if (user) {
      setFormData({ ...user, password: '' }); 
    } else {
      setFormData({ name: '', username: '', password: '', role: Role.LEADER, managedGroupId: 1 });
    }
    setError('');
  }, [user, isOpen]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.username || !formData.name) {
      setError('Vui lòng điền đủ tên hiển thị và tên đăng nhập');
      return;
    }
    if (!user && !formData.password) {
       setError('Vui lòng nhập mật khẩu cho tài khoản mới');
       return;
    }

    try {
      const userToSave = { ...formData } as User;
      if (userToSave.role === Role.GVCN) {
        delete userToSave.managedGroupId;
      }

      if (user) {
        StorageService.updateUser(user.username, userToSave);
      } else {
        StorageService.addUser(userToSave);
      }
      onSave();
      onClose();
    } catch (err: any) {
      setError(err.message);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-primary/40 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden animate-fade-in border border-white/20">
        <div className="bg-primary p-4 flex justify-between items-center text-white">
          <h3 className="font-bold text-lg flex items-center gap-2">
            <Icons.UserCog size={20} className="text-lime" />
            {user ? 'Sửa tài khoản' : 'Thêm tài khoản'}
          </h3>
          <button onClick={onClose} className="hover:bg-white/20 p-1 rounded-full transition-colors">
            <Icons.Close size={20} />
          </button>
        </div>
        
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Tên hiển thị</label>
            <input 
              type="text" 
              value={formData.name}
              onChange={e => setFormData({...formData, name: e.target.value})}
              className="w-full p-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary outline-none"
              placeholder="Ví dụ: Nguyễn Văn A"
            />
          </div>
          
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Tên đăng nhập</label>
              <input 
                type="text" 
                value={formData.username}
                onChange={e => setFormData({...formData, username: e.target.value})}
                className="w-full p-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary outline-none"
                placeholder="user1"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                {user ? 'Mật khẩu mới' : 'Mật khẩu'}
              </label>
              <input 
                type="password" 
                value={formData.password}
                onChange={e => setFormData({...formData, password: e.target.value})}
                className="w-full p-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary outline-none"
                placeholder={user ? "Giữ nguyên nếu trống" : "••••••"}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
             <div>
               <label className="block text-sm font-medium text-gray-700 mb-1">Vai trò</label>
               <select 
                 value={formData.role}
                 onChange={e => setFormData({...formData, role: e.target.value as Role})}
                 className="w-full p-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary outline-none"
               >
                 <option value={Role.LEADER}>Tổ trưởng</option>
                 <option value={Role.GVCN}>GVCN</option>
               </select>
             </div>
             
             {formData.role === Role.LEADER && (
               <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Quản lý Tổ</label>
                  <select 
                    value={formData.managedGroupId}
                    onChange={e => setFormData({...formData, managedGroupId: Number(e.target.value)})}
                    className="w-full p-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary outline-none"
                  >
                    {GROUPS.map(g => (
                      <option key={g.id} value={g.id}>{g.name}</option>
                    ))}
                  </select>
               </div>
             )}
          </div>

          {error && (
            <div className="text-rose text-sm bg-rose/10 p-2.5 rounded-xl border border-rose/20 flex items-center gap-2">
              <Icons.Alert size={14} /> {error}
            </div>
          )}

          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={onClose} className="px-4 py-2 border rounded-xl hover:bg-gray-50 text-gray-600 font-medium">Hủy</button>
            <button type="submit" className="px-4 py-2 bg-primary text-white rounded-xl hover:bg-[#4a6359] font-medium shadow-sm">Lưu</button>
          </div>
        </form>
      </div>
    </div>
  );
};

const UserManagement = ({ onBack, currentUser }: { onBack: () => void, currentUser: User }) => {
  const [users, setUsers] = useState<User[]>([]);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  useEffect(() => {
    loadUsers();
  }, []);

  const loadUsers = () => {
    setUsers(StorageService.getUsers());
  };

  const handleCreate = () => {
    setEditingUser(null);
    setIsModalOpen(true);
  };

  const handleEdit = (user: User) => {
    setEditingUser(user);
    setIsModalOpen(true);
  };

  const handleDelete = (username: string) => {
    if (username === currentUser.username) {
      alert("Không thể xóa tài khoản đang đăng nhập!");
      return;
    }
    if (confirm(`Bạn có chắc chắn muốn xóa tài khoản ${username}?`)) {
      StorageService.deleteUser(username);
      loadUsers();
    }
  };

  return (
    <div className="max-w-4xl mx-auto animate-fade-in">
      <div className="flex items-center justify-between mb-6">
        <button onClick={onBack} className="text-gray-500 hover:text-primary flex items-center gap-1 font-semibold transition-colors">
          ← Quay lại Dashboard
        </button>
        <button 
          onClick={handleCreate}
          className="bg-primary text-white px-5 py-2.5 rounded-xl hover:bg-[#4a6359] flex items-center gap-2 shadow-md transition-all active:scale-95 font-medium"
        >
          <Icons.UserPlus size={18} /> Thêm tài khoản
        </button>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="p-5 border-b border-gray-100 bg-peach/30 flex items-center gap-2">
           <div className="bg-white p-2 rounded-lg shadow-sm">
             <Icons.Shield className="text-primary" size={20} />
           </div>
           <h2 className="font-bold text-gray-800 text-lg">Quản lý tài khoản hệ thống</h2>
        </div>
        
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-gray-50 text-gray-500 text-sm border-b border-gray-200 uppercase tracking-wider">
              <th className="px-6 py-4 font-semibold">Tên hiển thị</th>
              <th className="px-6 py-4 font-semibold">Tên đăng nhập</th>
              <th className="px-6 py-4 font-semibold">Vai trò</th>
              <th className="px-6 py-4 font-semibold">Phụ trách</th>
              <th className="px-6 py-4 font-semibold text-right">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {users.map(user => (
              <tr key={user.username} className="hover:bg-peach/10 transition-colors">
                <td className="px-6 py-4 font-medium text-gray-800">{user.name}</td>
                <td className="px-6 py-4 text-gray-600">{user.username}</td>
                <td className="px-6 py-4">
                  <span className={`px-3 py-1 rounded-full text-xs font-bold ${
                    user.role === Role.GVCN 
                      ? 'bg-primary/20 text-primary' 
                      : 'bg-mint/40 text-green-800'
                  }`}>
                    {user.role}
                  </span>
                </td>
                <td className="px-6 py-4 text-gray-600">
                  {user.role === Role.LEADER ? `Tổ ${user.managedGroupId}` : 'Toàn lớp'}
                </td>
                <td className="px-6 py-4 text-right flex justify-end gap-2">
                  <button 
                    onClick={() => handleEdit(user)}
                    className="p-2 text-primary hover:bg-primary/10 rounded-lg transition-colors"
                    title="Chỉnh sửa"
                  >
                    <Icons.Edit size={18} />
                  </button>
                  {user.username !== currentUser.username && (
                    <button 
                      onClick={() => handleDelete(user.username)}
                      className="p-2 text-rose hover:bg-rose/10 rounded-lg transition-colors"
                      title="Xóa"
                    >
                      <Icons.Trash size={18} />
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <UserModal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)} 
        user={editingUser}
        onSave={loadUsers}
      />
    </div>
  );
};

// --- Class Management Component ---
const ClassManagement = ({ onBack }: { onBack: () => void }) => {
  const [students, setStudents] = useState<Student[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<Partial<Student>>({});
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setStudents(StorageService.getStudents());
  }, []);

  const handleExport = () => {
    const csvContent = StorageService.generateStudentCSV(students);
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'danh_sach_lop.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const text = evt.target?.result as string;
        const newStudents = StorageService.parseStudentCSV(text);
        if (confirm(`Tìm thấy ${newStudents.length} học sinh trong file. Bạn có muốn thay thế danh sách hiện tại không?`)) {
          StorageService.saveStudents(newStudents);
          setStudents(newStudents);
          alert('Nhập danh sách thành công!');
        }
      } catch (err: any) {
        alert('Lỗi nhập file: ' + err.message);
      }
    };
    reader.readAsText(file);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const startEdit = (student: Student) => {
    setEditingId(student.id);
    setEditForm({ ...student });
  };

  const saveEdit = () => {
    if (editingId && editForm.name) {
      StorageService.updateStudent(editForm as Student);
      setStudents(StorageService.getStudents());
      setEditingId(null);
    }
  };

  const deleteStudent = (id: string) => {
    if(confirm('Xóa học sinh này sẽ mất hết lịch sử điểm thi đua. Bạn chắc chứ?')) {
      const newStudents = students.filter(s => s.id !== id);
      StorageService.saveStudents(newStudents);
      setStudents(newStudents);
    }
  };

  const addNewStudent = () => {
    const newStudent: Student = {
      id: `hs_${Date.now()}`,
      name: 'Học sinh mới',
      groupId: 1,
      gender: 'Nam'
    };
    const newStudents = [...students, newStudent];
    StorageService.saveStudents(newStudents);
    setStudents(newStudents);
    startEdit(newStudent);
  };

  return (
    <div className="max-w-5xl mx-auto animate-fade-in">
       <div className="flex items-center justify-between mb-6">
        <button onClick={onBack} className="text-gray-500 hover:text-primary flex items-center gap-1 font-semibold transition-colors">
          ← Quay lại Dashboard
        </button>
        <div className="flex gap-2">
          <input 
            type="file" 
            ref={fileInputRef} 
            onChange={handleFileChange} 
            accept=".csv,.txt" 
            className="hidden" 
          />
          <button 
            onClick={() => fileInputRef.current?.click()}
            className="bg-white text-primary border border-primary/30 px-4 py-2 rounded-xl hover:bg-primary/5 flex items-center gap-2 shadow-sm font-medium transition-all"
          >
            <Icons.Upload size={18} /> Nhập Excel
          </button>
          <button 
            onClick={handleExport}
            className="bg-white text-green-700 border border-green-200 px-4 py-2 rounded-xl hover:bg-green-50 flex items-center gap-2 shadow-sm font-medium transition-all"
          >
            <Icons.Download size={18} /> Xuất File
          </button>
          <button 
            onClick={addNewStudent}
            className="bg-primary text-white px-4 py-2 rounded-xl hover:bg-[#4a6359] flex items-center gap-2 shadow-md font-medium transition-all"
          >
            <Icons.Plus size={18} /> Thêm HS
          </button>
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="p-5 border-b border-gray-100 bg-peach/30 flex items-center gap-2">
           <div className="bg-white p-2 rounded-lg shadow-sm">
             <Icons.FileSpreadsheet className="text-primary" size={20} />
           </div>
           <h2 className="font-bold text-gray-800 text-lg">Quản lý Danh sách Lớp</h2>
        </div>
        
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-gray-50 text-gray-500 font-semibold uppercase tracking-wider">
              <tr>
                <th className="px-6 py-4">STT</th>
                <th className="px-6 py-4">Họ và Tên</th>
                <th className="px-6 py-4">Tổ</th>
                <th className="px-6 py-4">Giới tính</th>
                <th className="px-6 py-4 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {students.map((student, idx) => (
                <tr key={student.id} className="hover:bg-peach/10 transition-colors">
                  <td className="px-6 py-3 text-gray-400 font-medium">{idx + 1}</td>
                  
                  {editingId === student.id ? (
                    <>
                      <td className="px-6 py-2">
                        <input 
                          autoFocus
                          value={editForm.name} 
                          onChange={e => setEditForm({...editForm, name: e.target.value})}
                          className="border border-primary rounded-lg px-3 py-1.5 w-full focus:ring-2 focus:ring-primary/20 outline-none"
                        />
                      </td>
                      <td className="px-6 py-2">
                        <select 
                          value={editForm.groupId} 
                          onChange={e => setEditForm({...editForm, groupId: Number(e.target.value)})}
                          className="border border-primary rounded-lg px-3 py-1.5 focus:ring-2 focus:ring-primary/20 outline-none"
                        >
                          {GROUPS.map(g => <option key={g.id} value={g.id}>{g.name}</option>)}
                        </select>
                      </td>
                      <td className="px-6 py-2">
                        <select 
                          value={editForm.gender} 
                          onChange={e => setEditForm({...editForm, gender: e.target.value as any})}
                          className="border border-primary rounded-lg px-3 py-1.5 focus:ring-2 focus:ring-primary/20 outline-none"
                        >
                          <option value="Nam">Nam</option>
                          <option value="Nữ">Nữ</option>
                        </select>
                      </td>
                      <td className="px-6 py-2 text-right">
                         <button onClick={saveEdit} className="text-white bg-green-600 px-3 py-1 rounded-lg font-medium mr-2 hover:bg-green-700">Lưu</button>
                         <button onClick={() => setEditingId(null)} className="text-gray-500 hover:text-gray-700">Hủy</button>
                      </td>
                    </>
                  ) : (
                    <>
                      <td className="px-6 py-4 font-bold text-gray-800">{student.name}</td>
                      <td className="px-6 py-4 text-gray-600">Tổ {student.groupId}</td>
                      <td className="px-6 py-4 text-gray-600">
                        <span className={`px-2 py-0.5 rounded text-xs border ${student.gender === 'Nam' ? 'bg-blue-50 text-blue-600 border-blue-100' : 'bg-pink-50 text-pink-600 border-pink-100'}`}>
                          {student.gender}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right flex justify-end gap-2">
                        <button 
                          onClick={() => startEdit(student)}
                          className="p-2 text-primary hover:bg-primary/10 rounded-lg transition-colors"
                        >
                          <Icons.Edit size={16} />
                        </button>
                        <button 
                          onClick={() => deleteStudent(student.id)}
                          className="p-2 text-rose hover:bg-rose/10 rounded-lg transition-colors"
                        >
                          <Icons.Trash size={16} />
                        </button>
                      </td>
                    </>
                  )}
                </tr>
              ))}
              {students.length === 0 && (
                <tr>
                  <td colSpan={5} className="text-center py-12 text-gray-400">
                    <Icons.FileSpreadsheet className="mx-auto mb-2 opacity-50" size={32} />
                    Danh sách trống. Hãy nhập file Excel hoặc thêm thủ công.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
      
      <div className="mt-6 p-4 bg-lime/20 text-gray-800 rounded-xl text-sm border border-lime flex gap-3 items-start">
         <Icons.Alert className="text-primary mt-0.5" size={18} />
         <div>
            <strong className="text-primary block mb-1">Lưu ý về file nhập:</strong>
            - File cần lưu dưới dạng <strong>CSV (Comma Separated Values)</strong>.<br/>
            - Các cột cần thiết: <strong>Họ tên, Tổ, Giới tính</strong>.<br/>
            - Ví dụ: <em>Nguyễn Văn A, 1, Nam</em>
         </div>
      </div>
    </div>
  );
};

// --- Helper Components ---

const Header = ({ appState, onLogout, onChangeView, weekInfo }: { appState: AppState, onLogout: () => void, onChangeView: (v: string) => void, weekInfo: { weekNum: number, dateRange: string } }) => {
  return (
    <header className="bg-primary text-white shadow-lg sticky top-0 z-40 border-b border-[#4a6359]">
      <div className="max-w-6xl mx-auto px-4 py-3 flex justify-between items-center">
        <div 
          className="flex items-center gap-3 cursor-pointer group" 
          onClick={() => onChangeView('dashboard')}
        >
          <div className="p-2 bg-white/10 rounded-xl group-hover:bg-lime/20 transition-colors ring-1 ring-white/20">
            <Icons.Trophy size={24} className="text-lime" />
          </div>
          <div>
            <h1 className="font-bold text-xl leading-tight tracking-tight uppercase">THI ĐUA HẰNG TUẦN - LỚP TÔI</h1>
            <div className="flex items-center gap-2 text-xs text-gray-200">
              <span className="bg-white/10 px-2 py-0.5 rounded font-medium">TUẦN {weekInfo.weekNum} {weekInfo.dateRange}</span>
              {appState.isLocked && (
                <span className="flex items-center gap-1 bg-rose/90 px-2 py-0.5 rounded text-white font-bold animate-pulse">
                  <Icons.Lock size={10} /> Đã khóa
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="hidden sm:block text-right mr-2">
             <div className="text-sm font-bold text-lime">{appState.currentUser?.name}</div>
             <div className="text-xs text-gray-300 opacity-80">{appState.currentUser?.role === Role.GVCN ? 'Giáo viên Chủ Nhiệm' : 'Tổ Trưởng'}</div>
          </div>
          
          {appState.currentUser?.role === Role.GVCN && (
             <>
                <button 
                  onClick={() => onChangeView('class_management')}
                  className="bg-white/10 hover:bg-white/20 p-2.5 rounded-xl transition-all text-white border border-transparent hover:border-white/30"
                  title="Quản lý Lớp"
                >
                  <Icons.Users size={20} />
                </button>
                <button 
                  onClick={() => onChangeView('user_management')}
                  className="bg-white/10 hover:bg-white/20 p-2.5 rounded-xl transition-all text-white border border-transparent hover:border-white/30"
                  title="Cài đặt hệ thống"
                >
                  <Icons.Settings size={20} />
                </button>
             </>
          )}

          <div className="h-8 w-[1px] bg-white/20 mx-1"></div>

          <button 
            onClick={onLogout}
            className="bg-rose hover:bg-[#b03546] p-2.5 rounded-xl transition-all text-white shadow-md hover:shadow-lg"
            title="Đăng xuất"
          >
            <Icons.Logout size={20} />
          </button>
        </div>
      </div>
    </header>
  );
};

const StatCard = ({ title, value, subtext, type = 'neutral' }: any) => {
  const colors = {
    neutral: 'bg-white border-gray-100 text-gray-800',
    success: 'bg-mint/10 border-mint text-green-800',
    warning: 'bg-peach/30 border-peach text-orange-900',
    danger: 'bg-rose/5 border-rose/30 text-rose'
  };

  return (
    <div className={`p-5 rounded-2xl border shadow-sm transition-transform hover:-translate-y-1 ${colors[type as keyof typeof colors]}`}>
      <h3 className="text-xs font-bold uppercase tracking-wider opacity-60 mb-1">{title}</h3>
      <div className="text-3xl font-bold">{value}</div>
      {subtext && <div className="text-sm font-medium opacity-80 mt-1">{subtext}</div>}
    </div>
  );
};

// --- Main App Component ---

const App: React.FC = () => {
  // --- State ---
  // Initial state calculation
  const initialWeekInfo = getSchoolWeekInfo();
  
  const [appState, setAppState] = useState<AppState>({
    currentWeek: initialWeekInfo.weekNum,
    isLocked: false,
    currentUser: null
  });

  const [students, setStudents] = useState<Student[]>([]);
  const [logs, setLogs] = useState<Log[]>([]);
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  
  // Views: 'dashboard' | 'student_detail' | 'user_management' | 'class_management'
  const [view, setView] = useState<string>('dashboard');
  const [detailStudentId, setDetailStudentId] = useState<string | null>(null);

  // --- Effects ---
  useEffect(() => {
    StorageService.init();
    const user = StorageService.getCurrentUser();
    if (user) {
      setAppState(prev => ({ ...prev, currentUser: user }));
    }
    refreshData();
  }, [view]);

  const refreshData = () => {
    setStudents(StorageService.getStudents());
    setLogs(StorageService.getLogs());
  };

  // --- Actions ---
  const handleLogin = (user: User) => {
    setAppState(prev => ({ ...prev, currentUser: user }));
    setView('dashboard');
  };

  const handleLogout = () => {
    StorageService.logout();
    setAppState(prev => ({ ...prev, currentUser: null }));
    setView('dashboard');
  };

  const handleAddLog = (rule: Rule, quantity: number, note: string) => {
    if (appState.isLocked) {
      alert("Tuần này đã khóa sổ, không thể thêm điểm.");
      return;
    }
    if (!selectedStudent || !appState.currentUser) return;

    const totalPoints = rule.points * quantity;
    const newLog: Log = {
      id: Date.now().toString(),
      studentId: selectedStudent.id,
      ruleId: rule.id,
      ruleDescription: rule.description,
      pointsChanged: totalPoints,
      timestamp: Date.now(),
      date: new Date().toISOString().split('T')[0],
      week: appState.currentWeek,
      recordedBy: appState.currentUser.name
    };

    StorageService.addLog(newLog);
    refreshData();
  };

  const handleDeleteLog = (logId: string) => {
    if (appState.isLocked) {
      alert("Tuần này đã khóa sổ, không thể xóa dữ liệu.");
      return;
    }
    if (confirm('Bạn có chắc muốn xóa log này không?')) {
      StorageService.deleteLog(logId);
      refreshData();
    }
  };

  const handleUpdateStudentName = (student: Student) => {
    if (appState.currentUser?.role !== Role.GVCN) return;
    const newName = prompt('Nhập tên mới cho học sinh:', student.name);
    if (newName && newName.trim() !== '' && newName !== student.name) {
      const updatedStudent = { ...student, name: newName.trim() };
      StorageService.updateStudent(updatedStudent);
      refreshData();
    }
  };

  const handleToggleLock = () => {
    if (appState.isLocked) {
      if (confirm('Mở lại sổ chấm điểm cho tuần này?\n\nTổ trưởng sẽ có thể tiếp tục nhập liệu.')) {
        setAppState(prev => ({ ...prev, isLocked: false }));
      }
    } else {
      if (confirm('Bạn có chắc chắn muốn khóa bảng điểm tuần này? Hành động này không thể hoàn tác.')) {
        setAppState(prev => ({ ...prev, isLocked: true }));
      }
    }
  };

  const openScoring = (student: Student) => {
    if (appState.isLocked) return;
    setSelectedStudent(student);
    setIsModalOpen(true);
  };

  const openStudentDetail = (studentId: string) => {
    setDetailStudentId(studentId);
    setView('student_detail');
  };

  // --- Classification Logic ---
  const getRank = (score: number) => {
    if (score >= 105) return 'Xuất sắc';
    if (score >= 95) return 'Tốt';
    if (score >= 85) return 'Khá';
    return 'Cần cố gắng';
  };

  // --- Export Report Logic ---
  const handleExportReport = () => {
    const groupsStats = GROUPS.map(g => ({
      ...g,
      avgScore: StorageService.calculateGroupAverage(g.id, appState.currentWeek)
    })).sort((a, b) => b.avgScore - a.avgScore);

    const studentReportList = [...students].map(s => {
      const score = StorageService.calculateStudentScore(s.id, appState.currentWeek);
      return {
        ...s,
        score,
        rank: getRank(score)
      };
    }).sort((a, b) => {
      if (a.groupId !== b.groupId) return a.groupId - b.groupId;
      return b.score - a.score;
    });

    const printWindow = window.open('', '_blank');
    if (!printWindow) return alert('Vui lòng cho phép popup để in báo cáo');

    const dateStr = new Date().toLocaleDateString('vi-VN');
    const weekInfo = getSchoolWeekInfo();

    const htmlContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>Báo cáo Thi đua Tuần ${appState.currentWeek}</title>
        <style>
          body { font-family: 'Times New Roman', serif; padding: 40px; }
          h1, h2, h3 { text-align: center; margin: 10px 0; }
          table { width: 100%; border-collapse: collapse; margin-top: 20px; margin-bottom: 20px; }
          th, td { border: 1px solid #000; padding: 8px; text-align: left; font-size: 14px; }
          th { background-color: #f0f0f0; text-align: center; }
          .text-center { text-align: center; }
          .text-right { text-align: right; }
          .bold { font-weight: bold; }
          .header { display: flex; justify-content: space-between; margin-bottom: 30px; }
          .signature { margin-top: 50px; display: flex; justify-content: space-around; }
          .status-badge { 
            border: 1px solid #000; padding: 5px 10px; display: inline-block; margin-bottom: 10px; font-weight: bold;
          }
        </style>
      </head>
      <body>
        <div class="header">
          <div class="text-center">
            TRƯỜNG THCS LAM SƠN<br/>
            LỚP CHỦ NHIỆM
          </div>
          <div class="text-center">
            CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM<br/>
            Độc lập - Tự do - Hạnh phúc
          </div>
        </div>

        <h1>BÁO CÁO THI ĐUA TUẦN ${appState.currentWeek}</h1>
        <p class="text-center">${weekInfo.dateRange}</p>
        <p class="text-center">Ngày lập: ${dateStr}</p>
        
        ${appState.isLocked ? '<div class="text-center"><span class="status-badge">ĐÃ KHÓA SỔ</span></div>' : ''}

        <h3>I. XẾP HẠNG CÁC TỔ</h3>
        <table>
          <thead>
            <tr>
              <th width="10%">Hạng</th>
              <th>Tên Tổ</th>
              <th width="20%">Điểm Trung Bình</th>
              <th width="30%">Xếp loại chung</th>
            </tr>
          </thead>
          <tbody>
            ${groupsStats.map((g, idx) => `
              <tr>
                <td class="text-center bold">${idx + 1}</td>
                <td>${g.name}</td>
                <td class="text-center bold">${g.avgScore}</td>
                <td class="text-center">${getRank(g.avgScore)}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>

        <h3>II. CHI TIẾT HỌC SINH</h3>
        <table>
          <thead>
            <tr>
              <th width="5%">STT</th>
              <th width="10%">Tổ</th>
              <th width="25%">Họ và Tên</th>
              <th width="10%">Giới tính</th>
              <th width="15%">Điểm tuần</th>
              <th width="20%">Xếp loại</th>
            </tr>
          </thead>
          <tbody>
            ${studentReportList.map((s, idx) => `
              <tr>
                <td class="text-center">${idx + 1}</td>
                <td class="text-center">${s.groupId}</td>
                <td>${s.name}</td>
                <td class="text-center">${s.gender}</td>
                <td class="text-center bold">${s.score}</td>
                <td class="text-center">${s.rank}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>

        <div class="signature">
          <div class="text-center">
            <strong>Lớp trưởng</strong><br/><br/><br/><br/>(Ký tên)
          </div>
          <div class="text-center">
            <strong>Giáo viên chủ nhiệm</strong><br/><br/><br/><br/>(Ký tên)
          </div>
        </div>
        <script>window.onload = function() { window.print(); }</script>
      </body>
      </html>
    `;

    printWindow.document.write(htmlContent);
    printWindow.document.close();
  };

  // --- Derived Data ---
  const getScore = (sid: string) => StorageService.calculateStudentScore(sid, appState.currentWeek);

  const groupData = GROUPS.map(g => ({
    name: g.name,
    score: StorageService.calculateGroupAverage(g.id, appState.currentWeek)
  })).sort((a, b) => b.score - a.score);

  const visibleStudents = useMemo(() => {
    if (!appState.currentUser) return [];
    if (appState.currentUser.role === Role.LEADER && appState.currentUser.managedGroupId) {
      return students.filter(s => s.groupId === appState.currentUser?.managedGroupId);
    }
    return students; 
  }, [students, appState.currentUser]);

  const displayStudents = useMemo(() => {
    const list = [...visibleStudents];
    if (appState.currentUser?.role === Role.GVCN) {
       return list.sort((a, b) => getScore(a.id) - getScore(b.id));
    }
    return list;
  }, [visibleStudents, logs, appState.currentUser?.role]);

  // --- Views ---

  const renderLeaderView = () => (
    <div className="space-y-6 max-w-3xl mx-auto animate-fade-in">
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex justify-between items-center relative overflow-hidden">
        <div className="absolute top-0 right-0 w-32 h-32 bg-peach/30 rounded-full blur-2xl -mr-10 -mt-10"></div>
        <div className="relative">
          <h2 className="text-2xl font-bold text-primary">Danh sách Tổ</h2>
          <p className="text-sm text-gray-500 font-medium">{new Date().toLocaleDateString('vi-VN', {weekday: 'long', day: 'numeric', month: 'numeric'})}</p>
        </div>
        <div className="flex items-center gap-3 relative">
          {appState.isLocked && (
            <span className="bg-rose/10 text-rose px-3 py-1.5 rounded-xl text-sm font-bold flex items-center gap-1 border border-rose/20">
              <Icons.Lock size={14} /> Đã khóa
            </span>
          )}
          <div className="bg-lime text-primary px-4 py-1.5 rounded-xl font-bold shadow-sm">
            {displayStudents.length} HS
          </div>
        </div>
      </div>
      
      {appState.isLocked && (
        <div className="bg-rose/5 text-rose p-4 rounded-2xl text-sm border border-rose/10 flex items-start gap-3">
           <Icons.Alert size={20} className="mt-0.5 shrink-0" />
           <span className="font-medium">Tuần này đã bị khóa sổ bởi GVCN. Bạn chỉ có thể xem điểm, không thể chỉnh sửa.</span>
        </div>
      )}

      <div className="grid gap-3">
        {displayStudents.map(student => {
          const score = getScore(student.id);
          const isLow = score < 85;
          return (
            <div key={student.id} className="bg-white p-4 rounded-2xl shadow-sm border border-gray-100 flex items-center justify-between transition-all hover:scale-[1.01] hover:shadow-md">
              <div className="flex items-center gap-4">
                <div className={`w-12 h-12 rounded-full flex items-center justify-center font-bold text-white text-lg shadow-sm ${student.gender === 'Nam' ? 'bg-[#5D7B6F]/80' : 'bg-[#CD4659]/80'}`}>
                  {student.name.split(' ').pop()?.charAt(0)}
                </div>
                <div>
                  <h3 className="font-bold text-gray-800 text-lg">{student.name}</h3>
                  <div className={`text-sm font-bold mt-0.5 px-2 py-0.5 rounded w-fit ${isLow ? 'text-rose bg-rose/10' : 'text-primary bg-primary/10'}`}>
                    {score} điểm
                  </div>
                </div>
              </div>
              <div className="flex gap-2">
                <button 
                  onClick={() => openScoring(student)}
                  disabled={appState.isLocked}
                  className={`w-12 h-12 flex items-center justify-center rounded-2xl transition-all shadow-sm ${
                    appState.isLocked 
                      ? 'bg-gray-100 text-gray-400 border border-gray-200 cursor-not-allowed' 
                      : 'bg-primary text-white hover:bg-[#4a6359] hover:shadow-md active:scale-95'
                  }`}
                >
                  <Icons.Plus size={24} />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );

  const renderTeacherDashboard = () => {
    const topGroup = groupData[0];
    const lowGroup = groupData[groupData.length - 1];
    const studentsWithIssues = students.filter(s => getScore(s.id) < 85).length;
    const weekInfo = getSchoolWeekInfo();

    return (
      <div className="space-y-6 max-w-6xl mx-auto animate-fade-in">
        {/* Actions Bar */}
        <div className="flex flex-col sm:flex-row justify-between items-center bg-peach/30 p-5 rounded-2xl border border-peach/50 gap-4">
          <div>
             <h2 className="font-bold text-xl text-primary flex items-center gap-2">
               Tổng quan tuần {appState.currentWeek}
               {appState.isLocked && <Icons.Lock size={20} className="text-rose" />}
             </h2>
             <p className="text-sm text-gray-600 font-medium">
               {appState.isLocked ? 'Dữ liệu đã được khóa. Mở khóa để chỉnh sửa.' : 'Dữ liệu đang được cập nhật từ các Tổ trưởng.'}
             </p>
          </div>
          <div className="flex gap-3">
            <button 
              onClick={handleToggleLock}
              className={`flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold shadow-sm transition-all border ${
                appState.isLocked
                  ? 'bg-white text-primary border-primary hover:bg-primary/5'
                  : 'bg-rose text-white border-rose hover:bg-[#b03546]'
              }`}
            >
              {appState.isLocked ? <Icons.Unlock size={18} /> : <Icons.Lock size={18} />}
              {appState.isLocked ? 'Mở lại sổ' : 'Khóa tuần'}
            </button>
            <button 
              onClick={handleExportReport}
              className="flex items-center gap-2 bg-white text-primary border border-primary/20 hover:bg-primary/5 px-5 py-2.5 rounded-xl font-bold shadow-sm transition-all"
            >
              <Icons.Printer size={18} />
              Xuất báo cáo
            </button>
          </div>
        </div>

        {/* Top Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-5">
          <StatCard title="Tuần hiện tại" value={`Tuần ${appState.currentWeek}`} subtext={weekInfo.dateRange} type={appState.isLocked ? 'warning' : 'neutral'} />
          <StatCard title="Tổ dẫn đầu" value={topGroup.name} subtext={`${topGroup.score} điểm TB`} type="success" />
          <StatCard title="Tổ cần nỗ lực" value={lowGroup.name} subtext={`${lowGroup.score} điểm TB`} type="warning" />
          <StatCard title="Cần lưu ý" value={studentsWithIssues} subtext="Học sinh < 85đ" type={studentsWithIssues > 0 ? 'danger' : 'neutral'} />
        </div>

        {/* Charts & Lists Grid */}
        <div className="grid md:grid-cols-2 gap-6">
          {/* Chart Section */}
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
            <h3 className="font-bold text-gray-800 mb-6 flex items-center gap-2 text-lg">
              <Icons.Dashboard size={20} className="text-primary"/>
              Thi đua giữa các tổ
            </h3>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={groupData}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#6b7280', fontSize: 12, fontWeight: 600}} dy={10} />
                  <YAxis hide />
                  <Tooltip 
                    cursor={{fill: '#f3f4f6'}}
                    contentStyle={{borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)', fontFamily: 'Be Vietnam Pro'}}
                  />
                  <Bar dataKey="score" radius={[8, 8, 0, 0]}>
                    {groupData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={index === 0 ? '#5D7B6F' : '#A4E8A0'} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Recent Logs (Condensed) */}
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex flex-col h-[400px]">
            <h3 className="font-bold text-gray-800 mb-4 flex items-center gap-2 text-lg">
              <Icons.History size={20} className="text-primary"/>
              Nhật ký chấm điểm mới nhất
            </h3>
            <div className="flex-1 overflow-y-auto pr-2 space-y-4 scrollbar-thin">
              {logs.slice(0, 10).map(log => (
                <div key={log.id} className="text-sm border-b border-gray-50 pb-3 last:border-0 last:pb-0">
                  <div className="flex justify-between items-start">
                    <span className="font-bold text-gray-800">
                      {students.find(s => s.id === log.studentId)?.name} 
                      <span className="text-gray-400 font-normal ml-1 text-xs">(Tổ {students.find(s => s.id === log.studentId)?.groupId})</span>
                    </span>
                    <span className="text-xs text-gray-400 whitespace-nowrap bg-gray-50 px-2 py-0.5 rounded">
                       {new Date(log.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                    </span>
                  </div>
                  <div className="flex justify-between mt-1.5">
                    <span className="text-gray-600 font-medium">{log.ruleDescription}</span>
                    <span className={`font-bold ${log.pointsChanged > 0 ? 'text-green-600' : 'text-rose'}`}>
                      {log.pointsChanged > 0 ? '+' : ''}{log.pointsChanged}
                    </span>
                  </div>
                </div>
              ))}
              {logs.length === 0 && <p className="text-gray-400 text-center text-sm py-10 italic">Chưa có dữ liệu tuần này</p>}
            </div>
          </div>
        </div>

        {/* Full Student List Table */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="p-5 border-b border-gray-100 flex justify-between items-center bg-peach/20">
            <h3 className="font-bold text-primary text-lg">Bảng theo dõi học sinh (Top dưới)</h3>
            <span className="text-xs text-gray-500 font-medium bg-white px-2 py-1 rounded-lg shadow-sm">Sắp xếp theo điểm thấp nhất</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-gray-50 text-gray-500 font-semibold uppercase tracking-wider">
                <tr>
                  <th className="px-5 py-4">Học sinh</th>
                  <th className="px-5 py-4 text-center">Tổ</th>
                  <th className="px-5 py-4 text-center">Điểm Tuần</th>
                  <th className="px-5 py-4 text-center">Xếp loại</th>
                  <th className="px-5 py-4 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {displayStudents.map(student => {
                   const score = getScore(student.id);
                   const rank = getRank(score);
                   let scoreColor = 'text-gray-800';
                   if(score >= 100) scoreColor = 'text-green-600 font-bold';
                   else if (score < 85) scoreColor = 'text-rose font-bold';

                   return (
                    <tr key={student.id} className="hover:bg-peach/10 group transition-colors">
                      <td className="px-5 py-3 font-medium text-gray-800 flex items-center gap-2">
                        {student.name}
                        <button 
                          onClick={(e) => { e.stopPropagation(); handleUpdateStudentName(student); }}
                          className="opacity-0 group-hover:opacity-100 text-gray-400 hover:text-primary transition-opacity p-1"
                          title="Sửa tên"
                        >
                          <Icons.Edit size={14} />
                        </button>
                      </td>
                      <td className="px-5 py-3 text-center text-gray-500 font-medium">{student.groupId}</td>
                      <td className={`px-5 py-3 text-center ${scoreColor}`}>{score}</td>
                      <td className="px-5 py-3 text-center">
                        <span className={`px-3 py-1 rounded-full text-xs font-bold ${
                          rank === 'Xuất sắc' ? 'bg-purple-100 text-purple-700' :
                          rank === 'Tốt' ? 'bg-mint/40 text-green-800' :
                          rank === 'Khá' ? 'bg-peach text-orange-800' : 'bg-rose/20 text-rose'
                        }`}>
                          {rank}
                        </span>
                      </td>
                      <td className="px-5 py-3 text-right">
                        <button 
                          onClick={() => openStudentDetail(student.id)}
                          className="text-primary hover:text-white font-bold text-xs px-3 py-1.5 rounded-lg bg-primary/10 hover:bg-primary transition-all"
                        >
                          Chi tiết
                        </button>
                      </td>
                    </tr>
                   );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  };

  const renderStudentDetail = () => {
    if (!detailStudentId) return null;
    const student = students.find(s => s.id === detailStudentId);
    if (!student) return null;

    const studentLogs = logs.filter(l => l.studentId === student.id).sort((a,b) => b.timestamp - a.timestamp);
    const score = getScore(student.id);
    const rank = getRank(score);
    const weekInfo = getSchoolWeekInfo();

    return (
      <div className="max-w-3xl mx-auto animate-fade-in">
        <button 
          onClick={() => setView('dashboard')}
          className="mb-6 text-gray-500 hover:text-primary flex items-center gap-1 text-sm font-bold uppercase tracking-wide transition-colors"
        >
          ← Quay lại
        </button>

        <div className="bg-white rounded-3xl shadow-xl border border-gray-100 overflow-hidden mb-8">
          <div className="bg-primary p-8 text-white flex justify-between items-center relative overflow-hidden">
             <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full blur-3xl -mr-16 -mt-16 pointer-events-none"></div>
            <div className="flex items-center gap-6 relative">
              <div className="w-20 h-20 bg-white text-primary rounded-full flex items-center justify-center text-3xl font-bold shadow-lg">
                 {student.name.split(' ').pop()?.charAt(0)}
              </div>
              <div>
                <h2 className="text-3xl font-bold flex items-center gap-3">
                  {student.name}
                  {appState.currentUser?.role === Role.GVCN && (
                    <button onClick={() => handleUpdateStudentName(student)} className="opacity-70 hover:opacity-100 transition-opacity bg-white/20 p-1.5 rounded-lg">
                      <Icons.Edit size={18} />
                    </button>
                  )}
                </h2>
                <div className="flex items-center gap-3 mt-2 opacity-90 font-medium">
                  <span className="bg-white/20 px-3 py-0.5 rounded-lg">Tổ {student.groupId}</span>
                  <span className="bg-white/20 px-3 py-0.5 rounded-lg">{student.gender}</span>
                  <span className={`px-3 py-0.5 rounded-lg text-primary bg-lime font-bold`}>{rank}</span>
                </div>
              </div>
            </div>
            <div className="text-center relative">
              <div className="text-5xl font-bold">{score}</div>
              <div className="text-sm opacity-80 font-medium uppercase tracking-widest mt-1">Điểm hiện tại</div>
            </div>
          </div>
          
          <div className="p-5 bg-peach/20 flex justify-end">
             {appState.isLocked ? (
                <span className="text-rose font-bold flex items-center gap-2 bg-white px-4 py-2 rounded-xl shadow-sm">
                  <Icons.Lock size={18} /> Tuần này đã khóa sổ
                </span>
             ) : (
               <button 
                  onClick={() => openScoring(student)}
                  className="bg-primary text-white px-6 py-3 rounded-xl hover:bg-[#4a6359] flex items-center gap-2 shadow-md hover:shadow-lg transition-all font-bold"
                >
                  <Icons.Plus size={20} /> Chấm điểm
                </button>
             )}
          </div>
        </div>

        <h3 className="font-bold text-gray-800 mb-4 text-xl flex items-center gap-2">
          <Icons.History className="text-primary"/> 
          Lịch sử ghi nhận (Tuần {weekInfo.weekNum})
        </h3>
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 divide-y divide-gray-100">
          {studentLogs.length === 0 ? (
             <div className="p-12 text-center text-gray-400 italic">Chưa có ghi nhận nào trong tuần này.</div>
          ) : (
            studentLogs.map(log => (
              <div key={log.id} className="p-5 flex justify-between items-center hover:bg-gray-50 transition-colors">
                <div className="flex gap-4">
                  <div className={`mt-1 p-3 rounded-xl h-fit shadow-sm ${log.pointsChanged > 0 ? 'bg-mint/30 text-green-700' : 'bg-rose/10 text-rose'}`}>
                    {log.pointsChanged > 0 ? <Icons.Trophy size={20}/> : <Icons.Alert size={20}/>}
                  </div>
                  <div>
                    <div className="font-bold text-gray-800 text-lg">{log.ruleDescription}</div>
                    <div className="text-sm text-gray-500 flex gap-2 font-medium mt-1">
                       <span>{new Date(log.timestamp).toLocaleDateString('vi-VN')}</span>
                       <span className="text-gray-300">•</span>
                       <span>{log.recordedBy}</span>
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-6">
                  <span className={`font-bold text-xl ${log.pointsChanged > 0 ? 'text-green-600' : 'text-rose'}`}>
                    {log.pointsChanged > 0 ? '+' : ''}{log.pointsChanged}
                  </span>
                  {appState.currentUser?.role === Role.GVCN && !appState.isLocked && (
                    <button 
                      onClick={() => handleDeleteLog(log.id)}
                      className="text-gray-300 hover:text-rose p-2 hover:bg-rose/10 rounded-lg transition-colors"
                      title="Xóa log"
                    >
                      <Icons.Trash size={18} />
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    );
  };

  if (!appState.currentUser) {
    return <LoginScreen onLogin={handleLogin} />;
  }
  
  const currentWeekInfo = getSchoolWeekInfo();

  return (
    <div className="min-h-screen bg-gray-50/50 pb-20 font-sans">
      <Header 
        appState={appState} 
        onLogout={handleLogout} 
        onChangeView={setView}
        weekInfo={currentWeekInfo}
      />

      <main className="px-4 py-8">
        {view === 'user_management' && appState.currentUser.role === Role.GVCN
          ? <UserManagement onBack={() => setView('dashboard')} currentUser={appState.currentUser} />
          : view === 'class_management' && appState.currentUser.role === Role.GVCN
            ? <ClassManagement onBack={() => setView('dashboard')} />
            : view === 'student_detail' 
              ? renderStudentDetail() 
              : appState.currentUser.role === Role.GVCN 
                ? renderTeacherDashboard()
                : renderLeaderView()
        }
      </main>

      <ScoreModal 
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        student={selectedStudent}
        onConfirm={handleAddLog}
      />
    </div>
  );
};

export default App;
