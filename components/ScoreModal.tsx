import React, { useState } from 'react';
import { Rule, RuleType, Student } from '../types';
import { RULES } from '../constants';
import { Icons } from './Icons';

interface ScoreModalProps {
  isOpen: boolean;
  onClose: () => void;
  student: Student | null;
  onConfirm: (rule: Rule, quantity: number, note: string) => void;
}

export const ScoreModal: React.FC<ScoreModalProps> = ({ isOpen, onClose, student, onConfirm }) => {
  const [selectedCategory, setSelectedCategory] = useState<string>('Chuyên cần');
  const [selectedRuleId, setSelectedRuleId] = useState<string>('');
  const [quantity, setQuantity] = useState<number>(1);
  const [note, setNote] = useState<string>('');

  if (!isOpen || !student) return null;

  const categories = Array.from(new Set(RULES.map(r => r.category)));
  const filteredRules = RULES.filter(r => r.category === selectedCategory);
  const selectedRule = RULES.find(r => r.id === selectedRuleId);

  const handleSubmit = () => {
    if (selectedRule) {
      onConfirm(selectedRule, quantity, note);
      // Reset
      setQuantity(1);
      setNote('');
      setSelectedRuleId('');
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-primary/40 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden animate-fade-in border border-white/20">
        <div className="bg-primary p-4 flex justify-between items-center text-white shadow-md">
          <h3 className="font-bold text-lg flex items-center gap-2">
            <Icons.User size={20} className="text-lime" />
            Chấm điểm: {student.name}
          </h3>
          <button onClick={onClose} className="hover:bg-white/20 p-1 rounded-full transition-colors">
            <Icons.Close size={20} />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {/* Category Selector */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2 uppercase tracking-wide">Nhóm tiêu chí</label>
            <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
              {categories.map(cat => (
                <button
                  key={cat}
                  onClick={() => { setSelectedCategory(cat); setSelectedRuleId(''); }}
                  className={`px-4 py-2 rounded-xl text-sm font-medium whitespace-nowrap transition-all shadow-sm ${
                    selectedCategory === cat 
                      ? 'bg-primary text-white ring-2 ring-offset-1 ring-primary' 
                      : 'bg-gray-100 text-gray-600 hover:bg-peach/50 hover:text-primary'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {/* Rule Selector */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2 uppercase tracking-wide">Hành vi / Lỗi</label>
            <div className="grid grid-cols-1 gap-2 max-h-56 overflow-y-auto pr-1">
              {filteredRules.map(rule => (
                <button
                  key={rule.id}
                  onClick={() => setSelectedRuleId(rule.id)}
                  className={`flex items-center justify-between p-3.5 rounded-xl border text-left transition-all ${
                    selectedRuleId === rule.id
                      ? rule.type === RuleType.BONUS 
                        ? 'border-mint bg-mint/20 ring-1 ring-mint shadow-sm' 
                        : 'border-rose bg-rose/10 ring-1 ring-rose shadow-sm'
                      : 'border-gray-100 hover:bg-gray-50'
                  }`}
                >
                  <span className="text-sm text-gray-800 font-medium">{rule.description}</span>
                  <span className={`text-sm font-bold ml-3 px-2 py-0.5 rounded ${
                    rule.type === RuleType.BONUS 
                      ? 'text-green-700 bg-mint/50' 
                      : 'text-rose bg-rose/10'
                  }`}>
                    {rule.points > 0 ? '+' : ''}{rule.points}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Quantity & Note */}
          {selectedRuleId && (
            <div className="grid grid-cols-3 gap-4 animate-fade-in bg-gray-50 p-4 rounded-xl border border-gray-100">
              <div className="col-span-1">
                <label className="block text-xs font-semibold text-gray-500 mb-1 uppercase">Số lần</label>
                <input 
                  type="number" 
                  min="1" 
                  max="10"
                  value={quantity}
                  onChange={(e) => setQuantity(parseInt(e.target.value) || 1)}
                  className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary outline-none font-bold text-center"
                />
              </div>
              <div className="col-span-2">
                <label className="block text-xs font-semibold text-gray-500 mb-1 uppercase">Ghi chú</label>
                <input 
                  type="text" 
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Chi tiết..."
                  className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary outline-none"
                />
              </div>
            </div>
          )}
        </div>

        <div className="p-4 bg-gray-50 border-t flex justify-end gap-3">
          <button 
            onClick={onClose}
            className="px-5 py-2.5 text-gray-600 bg-white border border-gray-300 rounded-xl hover:bg-gray-100 font-medium transition-colors"
          >
            Hủy bỏ
          </button>
          <button 
            onClick={handleSubmit}
            disabled={!selectedRuleId}
            className={`px-5 py-2.5 text-white rounded-xl flex items-center gap-2 font-medium shadow-md transition-all transform active:scale-95 ${
              !selectedRuleId 
                ? 'bg-gray-300 cursor-not-allowed' 
                : selectedRule?.type === RuleType.BONUS 
                  ? 'bg-green-600 hover:bg-green-700' 
                  : 'bg-rose hover:bg-[#b03546]'
            }`}
          >
            <Icons.Check size={18} />
            Lưu điểm
          </button>
        </div>
      </div>
    </div>
  );
};