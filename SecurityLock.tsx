
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';

const loadFromLocalStorage = <T,>(key: string, initialValue: T): T => {
    try {
        const item = window.localStorage.getItem(key);
        return item ? JSON.parse(item) : initialValue;
    } catch (error) {
        console.error(`Error loading ${key} from localStorage`, error);
        return initialValue;
    }
};

const availableColors = [
    { id: 'red', name: 'أحمر', bg: 'bg-red-500' },
    { id: 'blue', name: 'أزرق', bg: 'bg-blue-500' },
    { id: 'green', name: 'أخضر', bg: 'bg-green-500' },
    { id: 'yellow', name: 'أصفر', bg: 'bg-yellow-400' },
    { id: 'purple', name: 'بنفسجي', bg: 'bg-purple-500' },
    { id: 'orange', name: 'برتقالي', bg: 'bg-orange-500' },
    { id: 'pink', name: 'وردي', bg: 'bg-pink-500' },
    { id: 'teal', name: 'تركواز', bg: 'bg-teal-500' },
];

const arabicNumbersMap: { [key: string]: string } = {
    'واحد': '1', 'اثنان': '2', 'تنين': '2', 'ثلاثة': '3', 'تلاتة': '3', 'اربعة': '4', 'أربعة': '4',
    'خمسة': '5', 'ستة': '6', 'سبعة': '7', 'ثمانية': '8', 'تمانية': '8', 'تسعة': '9', 'صفر': '0',
    'one': '1', 'two': '2', 'three': '3', 'four': '4', 'five': '5', 'six': '6', 'seven': '7', 'eight': '8', 'nine': '9', 'zero': '0'
};

interface SecurityLockProps {
    title: string;
    storageKey: string;
    onUnlockSuccess: () => void;
}

const SecurityLock: React.FC<SecurityLockProps> = ({ title, storageKey, onUnlockSuccess }) => {
    type View = 'login' | 'verifyCurrent' | 'setNew';
    
    const [password, setPassword] = useState<{numbers: string; colors: string[]} | null>(() => loadFromLocalStorage(storageKey, null));
    const [view, setView] = useState<View>(() => password ? 'login' : 'setNew');
    const [isInitialSetup, setIsInitialSetup] = useState<boolean>(() => password === null);

    const [numberInput, setNumberInput] = useState('');
    const [selectedColors, setSelectedColors] = useState<string[]>([]);
    
    const [newNumberInput, setNewNumberInput] = useState('');
    const [newSelectedColors, setNewSelectedColors] = useState<string[]>([]);
    
    const [confirmNumberInput, setConfirmNumberInput] = useState('');
    const [confirmSelectedColors, setConfirmSelectedColors] = useState<string[]>([]);

    const [error, setError] = useState('');
    const [shake, setShake] = useState(false);
    const [isListening, setIsListening] = useState(false);
    
    const navigate = useNavigate();
    const activeInputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        if (!(view === 'setNew' && isInitialSetup)) {
            activeInputRef.current?.focus();
        }
    }, [view, isInitialSetup]);

    const triggerShake = () => {
        setShake(true);
        setTimeout(() => setShake(false), 820);
    };
    
    const handleClear = useCallback(() => {
        setNumberInput('');
        setSelectedColors([]);
        setNewNumberInput('');
        setNewSelectedColors([]);
        setConfirmNumberInput('');
        setConfirmSelectedColors([]);
        setError('');
        activeInputRef.current?.focus();
    }, []);

    const startVoiceRecognition = (setNumInput: (val: string) => void) => {
        const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
        if (!SpeechRecognition) {
            alert("متصفحك لا يدعم التعرف على الصوت.");
            return;
        }

        const recognition = new SpeechRecognition();
        recognition.lang = 'ar-SA';
        recognition.interimResults = false;
        recognition.maxAlternatives = 1;

        recognition.onstart = () => setIsListening(true);
        recognition.onend = () => setIsListening(false);

        recognition.onresult = (event: any) => {
            const transcript = event.results[0][0].transcript.toLowerCase();
            const words = transcript.split(/\s+/);
            let resultDigits = "";

            for (const word of words) {
                if (arabicNumbersMap[word]) {
                    resultDigits += arabicNumbersMap[word];
                } else if (!isNaN(parseInt(word))) {
                    resultDigits += word;
                }
            }

            const cleanDigits = resultDigits.replace(/[^0-9]/g, '').slice(0, 4);
            if (cleanDigits) {
                setNumInput(cleanDigits);
                setError('');
            } else {
                setError('لم نتمكن من التعرف على الأرقام. حاول مرة أخرى.');
            }
        };

        recognition.onerror = () => {
            setIsListening(false);
            setError('خطأ في الاتصال بالميكروفون.');
        };

        recognition.start();
    };

    const handleUnlock = () => {
        if (!password) return;
        if (numberInput === password.numbers && JSON.stringify(selectedColors) === JSON.stringify(password.colors)) {
            onUnlockSuccess();
        } else {
            setError('التسلسل غير صحيح. حاول مرة أخرى.');
            triggerShake();
            setTimeout(handleClear, 820);
        }
    };
    
    const handleVerify = () => {
        if (!password) return;
        if (numberInput === password.numbers && JSON.stringify(selectedColors) === JSON.stringify(password.colors)) {
            setView('setNew');
            handleClear();
        } else {
            setError('الرمز الحالي غير صحيح.');
            triggerShake();
            setTimeout(handleClear, 820);
        }
    };
    
    const handleSaveNewPassword = () => {
        if(newNumberInput.length < 4 || newSelectedColors.length < 4) {
             setError('الرجاء إكمال الرمز الجديد (4 أرقام و 4 ألوان).');
             triggerShake();
             return;
        }
        if(newNumberInput !== confirmNumberInput || JSON.stringify(newSelectedColors) !== JSON.stringify(confirmSelectedColors)) {
            setError('الرمزان غير متطابقين.');
            triggerShake();
            return;
        }
        
        const newPass = { numbers: newNumberInput, colors: newSelectedColors };
        setPassword(newPass);
        window.localStorage.setItem(storageKey, JSON.stringify(newPass));
        
        if (isInitialSetup) {
            onUnlockSuccess();
        } else {
            setView('login');
        }
        setIsInitialSetup(false);
        handleClear();
    };

    const renderInputSection = (title: string, num: string, setNum: (v: string) => void, cols: string[], setCols: React.Dispatch<React.SetStateAction<string[]>>) => (
        <div className="space-y-4">
            <h3 className="text-lg font-semibold text-slate-300">{title}</h3>
            <div className="flex gap-2">
                <input
                    ref={activeInputRef}
                    type="password"
                    maxLength={4}
                    value={num}
                    onChange={(e) => setNum(e.target.value.replace(/[^0-9]/g, '').slice(0, 4))}
                    className="flex-grow p-3 bg-slate-700 border border-slate-600 rounded-lg text-2xl font-mono text-center tracking-widest focus:ring-2 focus:ring-cyan-500 outline-none"
                    placeholder="----"
                />
                <button 
                    onClick={() => startVoiceRecognition(setNum)}
                    className={`p-3 rounded-lg transition-all ${isListening ? 'bg-red-500 animate-pulse' : 'bg-slate-700 hover:bg-slate-600'} text-white`}
                    title="قل الرمز صوتياً"
                >
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-20a3 3 0 013 3v5a3 3 0 01-3 3 3 3 0 01-3-3V6a3 3 0 013-3z" />
                    </svg>
                </button>
            </div>
            <div className="grid grid-cols-4 gap-2">
                {availableColors.map(c => (
                    <button
                        key={c.id}
                        onClick={() => cols.length < 4 && !cols.includes(c.id) && setCols([...cols, c.id])}
                        disabled={cols.length >= 4 || cols.includes(c.id)}
                        className={`h-12 rounded-lg ${c.bg} transition-all hover:scale-105 disabled:opacity-20 ${cols.includes(c.id) ? 'ring-4 ring-cyan-500 ring-offset-2 ring-offset-slate-800' : ''}`}
                    />
                ))}
            </div>
            {cols.length > 0 && (
                <button onClick={() => setCols([])} className="w-full text-sm text-slate-400 hover:text-white underline">مسح الألوان</button>
            )}
        </div>
    );

    const renderDisplay = (num: string, cols: string[]) => (
        <div className="bg-slate-900/50 p-4 rounded-xl mb-6 flex flex-col items-center gap-3">
            <div className="flex gap-2">
                {[0,1,2,3].map(i => (
                    <div key={i} className="w-8 h-8 bg-slate-700 rounded flex items-center justify-center text-xl font-bold text-cyan-400">
                        {num[i] ? '•' : ''}
                    </div>
                ))}
            </div>
            <div className="flex gap-2">
                {[0,1,2,3].map(i => (
                    <div key={i} className={`w-8 h-2 rounded ${availableColors.find(c => c.id === cols[i])?.bg || 'bg-slate-700'}`} />
                ))}
            </div>
        </div>
    );

    return (
        <div className={`flex justify-center items-center h-full ${shake ? 'animate-shake' : ''}`}>
            <div className="bg-slate-800 p-8 rounded-2xl border border-slate-700 w-full max-w-md shadow-2xl">
                <h1 className="text-2xl font-bold text-cyan-400 mb-6 text-center">{view === 'setNew' ? 'إعداد رمز جديد' : title}</h1>
                
                {view === 'login' && (
                    <div className="space-y-6">
                        {renderDisplay(numberInput, selectedColors)}
                        {error && <p className="text-red-400 text-sm text-center">{error}</p>}
                        {renderInputSection("أدخل الرمز الحالي", numberInput, setNumberInput, selectedColors, setSelectedColors)}
                        <button onClick={handleUnlock} disabled={numberInput.length !== 4 || selectedColors.length !== 4} className="w-full bg-cyan-600 py-3 rounded-xl font-bold hover:bg-cyan-700 disabled:opacity-50">فتح</button>
                        <div className="flex gap-2">
                            <button onClick={() => navigate(-1)} className="flex-1 bg-slate-700 py-2 rounded-lg">رجوع</button>
                            <button onClick={() => { setView('verifyCurrent'); handleClear(); }} className="flex-1 bg-amber-600/20 text-amber-400 py-2 rounded-lg">تغيير الرمز</button>
                        </div>
                    </div>
                )}

                {view === 'verifyCurrent' && (
                    <div className="space-y-6">
                        <p className="text-slate-400 text-center text-sm">أدخل الرمز الحالي أولاً لتتمكن من تغييره</p>
                        {renderDisplay(numberInput, selectedColors)}
                        {renderInputSection("تأكيد الرمز الحالي", numberInput, setNumberInput, selectedColors, setSelectedColors)}
                        <button onClick={handleVerify} className="w-full bg-amber-600 py-3 rounded-xl font-bold">تحقق</button>
                        <button onClick={() => setView('login')} className="w-full text-slate-400">إلغاء</button>
                    </div>
                )}

                {view === 'setNew' && (
                    <div className="space-y-8">
                        <div className="space-y-4">
                            {renderDisplay(newNumberInput, newSelectedColors)}
                            {renderInputSection("الرمز الجديد", newNumberInput, setNewNumberInput, newSelectedColors, setNewSelectedColors)}
                        </div>
                        <div className="border-t border-slate-700 pt-6 space-y-4">
                            {renderDisplay(confirmNumberInput, confirmSelectedColors)}
                            {renderInputSection("تأكيد الرمز الجديد", confirmNumberInput, setConfirmNumberInput, confirmSelectedColors, setConfirmSelectedColors)}
                        </div>
                        <button onClick={handleSaveNewPassword} className="w-full bg-green-600 py-3 rounded-xl font-bold">حفظ</button>
                    </div>
                )}
            </div>
            <style>{`
                @keyframes shake { 10%, 90% { transform: translate3d(-1px, 0, 0); } 40%, 60% { transform: translate3d(4px, 0, 0); } }
                .animate-shake { animation: shake 0.8s both; }
            `}</style>
        </div>
    );
};

export default SecurityLock;
