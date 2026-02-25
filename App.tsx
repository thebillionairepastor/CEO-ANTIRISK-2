
import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Menu, Send, Plus, Search, RefreshCw, Download, FileText, ChevronRight, ShieldAlert, BookOpen, Globe, Briefcase, Lightbulb, Settings, MessageCircle, Mail, X, Bell, Database, Upload, Pin, PinOff, BarChart2, Sparkles, Copy, Lock, ShieldCheck, Fingerprint, Eye, Paperclip, XCircle, Bookmark, BookmarkCheck, LayoutGrid, ListFilter, Wand2, Map, ExternalLink, Image as ImageIcon, Target, User, Phone, Key, ChevronDown, Check, ChevronLeft, Save, Trash2 } from 'lucide-react';
import Navigation from './components/Navigation';
import MarkdownRenderer from './components/MarkdownRenderer';
import ShareButton from './components/ShareButton';
import IncidentChart from './components/IncidentChart';
import { View, ChatMessage, Template, SecurityRole, StoredReport, WeeklyTip, UserProfile, KnowledgeDocument, SavedTrend, StoredTrainingModule } from './types';
import { STATIC_TEMPLATES, SECURITY_TRAINING_DB } from './constants';
import { generateAdvisorResponse, generateTrainingModule, analyzeReport, fetchBestPractices, generateWeeklyTip, getTrainingSuggestions, analyzePatrolEffectiveness, fetchTopicSuggestions, generateTrainingImage, streamAdvisorResponse } from './services/geminiService';

const AntiRiskLogo = ({ className = "w-24 h-24", light = false }: { className?: string; light?: boolean }) => (
  <svg viewBox="0 0 100 100" className={className} xmlns="http://www.w3.org/2000/svg">
    <path d="M50 5 L95 85 L5 85 Z" fill={light ? "#1e293b" : "#000000"} />
    <path d="M50 15 L85 80 L15 80 Z" fill={light ? "#334155" : "#000000"} />
    <circle cx="50" cy="55" r="30" fill="white" />
    <text x="50" y="68" fontFamily="Arial, sans-serif" fontSize="38" fontWeight="bold" fill="black" textAnchor="middle">AR</text>
    <rect x="0" y="85" width="100" height="15" fill="#000" />
    <text x="50" y="96" fontFamily="Arial, sans-serif" fontSize="8" fontWeight="bold" fill="white" textAnchor="middle">ANTI-RISK SECURITY</text>
  </svg>
);

function App() {
  const [appState, setAppState] = useState<'SPLASH' | 'PIN_ENTRY' | 'PIN_SETUP' | 'KEY_SELECT' | 'READY'>('SPLASH');
  const [pinInput, setPinInput] = useState('');
  const [setupStep, setSetupStep] = useState(1);
  const [tempPin, setTempPin] = useState('');
  const [isPinError, setIsPinError] = useState(false);
  const [splashProgress, setSplashProgress] = useState(0);
  const [storedPin, setStoredPin] = useState<string | null>(() => localStorage.getItem('security_app_vault_pin'));
  const [currentView, setCurrentView] = useState<View>(View.DASHBOARD);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showNewTipAlert, setShowNewTipAlert] = useState<WeeklyTip | null>(null);

  const [userProfile, setUserProfile] = useState<UserProfile>(() => {
    const saved = localStorage.getItem('security_app_profile');
    return saved ? JSON.parse(saved) : { name: 'Executive Director', phoneNumber: '', email: '', preferredChannel: 'WhatsApp' };
  });

  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    const saved = localStorage.getItem('security_app_chat');
    return saved ? JSON.parse(saved) : [{
      id: 'welcome',
      role: 'model',
      text: `Hello CEO ${userProfile.name ? userProfile.name : ''}. AntiRisk Intelligence Vault is active. How can I assist with your strategic security operations today?`,
      timestamp: Date.now()
    }];
  });

  const [storedReports, setStoredReports] = useState<StoredReport[]>(() => {
    const saved = localStorage.getItem('security_app_reports');
    return saved ? JSON.parse(saved) : [];
  });

  const [weeklyTips, setWeeklyTips] = useState<WeeklyTip[]>(() => {
    const saved = localStorage.getItem('security_app_weekly_tips');
    return saved ? JSON.parse(saved) : [];
  });

  const [knowledgeBase, setKnowledgeBase] = useState<KnowledgeDocument[]>(() => {
    const saved = localStorage.getItem('security_app_kb');
    return saved ? JSON.parse(saved) : [];
  });

  const [savedTraining, setSavedTraining] = useState<StoredTrainingModule[]>(() => {
    const saved = localStorage.getItem('security_app_training');
    return saved ? JSON.parse(saved) : [];
  });

  const [inputMessage, setInputMessage] = useState('');
  const [isAdvisorThinking, setIsAdvisorThinking] = useState(false);
  const [advisorViewMode, setAdvisorViewMode] = useState<'CHAT' | 'PINNED'>('CHAT');
  const [showKbModal, setShowKbModal] = useState(false);
  const [newDocTitle, setNewDocTitle] = useState('');
  const [newDocContent, setNewDocContent] = useState('');
  
  // Training Engine State
  const [trainingTopic, setTrainingTopic] = useState('');
  const [trainingWeek, setTrainingWeek] = useState<number>(1);
  const [trainingRole, setTrainingRole] = useState<SecurityRole>(SecurityRole.GUARD);
  const [isRoleDropdownOpen, setIsRoleDropdownOpen] = useState(false);
  const [trainingContent, setTrainingContent] = useState('');
  const [trainingSources, setTrainingSources] = useState<Array<{ title: string; url: string }> | undefined>(undefined);
  const [isTrainingLoading, setIsTrainingLoading] = useState(false);
  const [isSmartSuggesting, setIsSmartSuggesting] = useState(false);
  const [trainingCategory, setTrainingCategory] = useState<string | null>(null);
  const [hasSavedCurrentModule, setHasSavedCurrentModule] = useState(false);

  const [reportText, setReportText] = useState('');
  const [analysisResult, setAnalysisResult] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analyzerTab, setAnalyzerTab] = useState<'DAILY' | 'PATROL'>('DAILY');
  const [bpTopic, setBpTopic] = useState('');
  const [bpContent, setBpContent] = useState<{ text: string; sources?: Array<{ title: string; url: string }> } | null>(null);
  const [isBpLoading, setIsBpLoading] = useState(false);
  const [isTipLoading, setIsTipLoading] = useState(false);

  // Toolkit specific state
  const [toolkitSearch, setToolkitSearch] = useState('');

  // Handle global API errors to re-trigger key selection
  useEffect(() => {
    const handleError = (e: any) => {
      console.warn("Gemini API Error detected:", e.detail);
      setAppState('KEY_SELECT');
    };
    window.addEventListener('gemini-api-error', handleError);
    return () => window.removeEventListener('gemini-api-error', handleError);
  }, []);

  // Auto-generate Global Security Trend when the app is Ready
  useEffect(() => {
    if (appState === 'READY' && !bpContent) {
      handleFetchBP();
    }
  }, [appState]);

  // Intelligence Topic Engine State
  const [isTopicSearchFocused, setIsTopicSearchFocused] = useState(false);
  const [placeholderTopic, setPlaceholderTopic] = useState('');
  const [currentTopicIndex, setCurrentTopicIndex] = useState(0);
  const [aiSuggestions, setAiSuggestions] = useState<string[]>([]);
  const [isAiSuggesting, setIsAiSuggesting] = useState(false);
  const topicDropdownRef = useRef<HTMLDivElement>(null);
  const roleDropdownRef = useRef<HTMLDivElement>(null);

  const allTopicsSorted = useMemo(() => {
    const staticTopics = Object.values(SECURITY_TRAINING_DB).flat();
    return Array.from(new Set([...staticTopics, ...aiSuggestions])).sort((a, b) => a.localeCompare(b));
  }, [aiSuggestions]);

  const filteredTopics = useMemo(() => {
    if (!trainingTopic) return allTopicsSorted.slice(0, 15);
    const search = trainingTopic.toLowerCase();
    return allTopicsSorted.filter(t => t.toLowerCase().includes(search)).slice(0, 20);
  }, [trainingTopic, allTopicsSorted]);

  const isTopicInDatabase = useMemo(() => {
    return allTopicsSorted.some(t => t.toLowerCase() === trainingTopic.toLowerCase());
  }, [trainingTopic, allTopicsSorted]);

  useEffect(() => {
    if (!trainingTopic || trainingTopic.length < 3) return;
    const timeout = setTimeout(async () => {
      setIsAiSuggesting(true);
      const suggestions = await fetchTopicSuggestions(trainingTopic);
      setAiSuggestions(prev => Array.from(new Set([...prev, ...suggestions])));
      setIsAiSuggesting(false);
    }, 1000);
    return () => clearTimeout(timeout);
  }, [trainingTopic]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (topicDropdownRef.current && !topicDropdownRef.current.contains(event.target as Node)) {
        setIsTopicSearchFocused(false);
      }
      if (roleDropdownRef.current && !roleDropdownRef.current.contains(event.target as Node)) {
        setIsRoleDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    let timeout: any;
    let charIndex = 0;
    const targetTopic = allTopicsSorted[currentTopicIndex] || "Patrol Integrity Fundamentals";
    const typeWriter = () => {
      if (charIndex <= targetTopic.length) {
        setPlaceholderTopic(`e.g. ${targetTopic.substring(0, charIndex)}`);
        charIndex++;
        timeout = setTimeout(typeWriter, 50);
      } else {
        timeout = setTimeout(() => {
          setCurrentTopicIndex((prev) => (prev + 1) % allTopicsSorted.length);
        }, 3000);
      }
    };
    typeWriter();
    return () => clearTimeout(timeout);
  }, [currentTopicIndex, allTopicsSorted]);

  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => { localStorage.setItem('security_app_profile', JSON.stringify(userProfile)); }, [userProfile]);
  useEffect(() => { localStorage.setItem('security_app_chat', JSON.stringify(messages)); chatEndRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages]);
  useEffect(() => { localStorage.setItem('security_app_reports', JSON.stringify(storedReports)); }, [storedReports]);
  useEffect(() => { localStorage.setItem('security_app_weekly_tips', JSON.stringify(weeklyTips)); }, [weeklyTips]);
  useEffect(() => { localStorage.setItem('security_app_kb', JSON.stringify(knowledgeBase)); }, [knowledgeBase]);
  useEffect(() => { localStorage.setItem('security_app_training', JSON.stringify(savedTraining)); }, [savedTraining]);

  useEffect(() => {
    if (appState === 'SPLASH') {
      const startTime = Date.now();
      const duration = 2000;
      const timer = setInterval(() => {
        const elapsed = Date.now() - startTime;
        const progress = Math.min((elapsed / duration) * 100, 100);
        setSplashProgress(progress);
        if (progress >= 100) {
          clearInterval(timer);
          setTimeout(() => setAppState(storedPin ? 'PIN_ENTRY' : 'PIN_SETUP'), 300);
        }
      }, 30);
      return () => clearInterval(timer);
    }
  }, [appState, storedPin]);

  const handlePinDigit = (digit: string) => {
    if (pinInput.length >= 4) return;
    const newPin = pinInput + digit;
    setPinInput(newPin);
    setIsPinError(false);
    if (newPin.length === 4) {
      if (appState === 'PIN_ENTRY') {
        if (newPin === storedPin) checkKeySelection();
        else { setIsPinError(true); setTimeout(() => setPinInput(''), 500); }
      } else {
        if (setupStep === 1) { setTempPin(newPin); setSetupStep(2); setPinInput(''); }
        else {
          if (newPin === tempPin) { 
            localStorage.setItem('security_app_vault_pin', newPin); 
            setStoredPin(newPin); 
            checkKeySelection();
          }
          else { setIsPinError(true); setSetupStep(1); setPinInput(''); }
        }
      }
    }
  };

  const checkKeySelection = async () => {
    const hasKey = await window.aistudio.hasSelectedApiKey();
    if (hasKey) {
      setAppState('READY');
    } else {
      setAppState('KEY_SELECT');
    }
  };

  const handleOpenKeySelection = async () => {
    await window.aistudio.openSelectKey();
    // Proceed to app after triggering selection as per race condition notes
    setAppState('READY');
  };

  const handleSendMessage = async () => {
    if (!inputMessage.trim() || isAdvisorThinking) return;
    
    const userMsgId = Date.now().toString();
    const aiMsgId = userMsgId + '_ai';
    
    const userMsg: ChatMessage = { 
      id: userMsgId, 
      role: 'user', 
      text: inputMessage, 
      timestamp: Date.now() 
    };
    
    const initialAiMsg: ChatMessage = {
      id: aiMsgId,
      role: 'model',
      text: '',
      timestamp: Date.now() + 1,
      isPinned: false
    };

    setMessages(prev => [...prev, userMsg, initialAiMsg]);
    setInputMessage('');
    setIsAdvisorThinking(true);

    try {
      const stream = streamAdvisorResponse(messages, inputMessage, knowledgeBase);
      let fullText = '';
      
      for await (const chunk of stream) {
        fullText += chunk;
        setMessages(prev => prev.map(msg => 
          msg.id === aiMsgId ? { ...msg, text: fullText } : msg
        ));
      }
    } catch (err) {
      console.error("Chat Stream Error:", err);
      setMessages(prev => prev.map(msg => 
        msg.id === aiMsgId ? { ...msg, text: "Connectivity lost. Retrying synchronization..." } : msg
      ));
    } finally {
      setIsAdvisorThinking(false);
    }
  };

  const togglePinMessage = (messageId: string) => {
    setMessages(prev => prev.map(msg => 
      msg.id === messageId ? { ...msg, isPinned: !msg.isPinned } : msg
    ));
  };

  const pinnedMessages = useMemo(() => {
    return messages.filter(msg => msg.isPinned);
  }, [messages]);

  const handleAnalyzeReport = async () => {
    if (!reportText) return;
    setIsAnalyzing(true);
    const result = await analyzeReport(reportText, storedReports);
    setAnalysisResult(result);
    setStoredReports(prev => [{ id: Date.now().toString(), timestamp: Date.now(), dateStr: new Date().toLocaleDateString(), content: reportText, analysis: result }, ...prev]);
    setIsAnalyzing(false);
  };

  const handleAnalyzePatrols = async () => {
    setIsAnalyzing(true);
    const result = await analyzePatrolEffectiveness(storedReports, knowledgeBase);
    setAnalysisResult(result);
    setIsAnalyzing(false);
  };

  const handleGenerateTraining = async () => {
    if (!trainingTopic) return;
    setIsTrainingLoading(true);
    setTrainingSources(undefined);
    setIsTopicSearchFocused(false);
    setHasSavedCurrentModule(false);
    const result = await generateTrainingModule(trainingTopic, trainingWeek, trainingRole);
    setTrainingContent(result.text);
    setTrainingSources(result.sources);
    setIsTrainingLoading(false);
  };

  const handleSmartAutoGenerate = async () => {
    setIsSmartSuggesting(true);
    const suggestions = await getTrainingSuggestions(storedReports);
    const selectedTopic = suggestions[0] || allTopicsSorted[0];
    setTrainingTopic(selectedTopic);
    setIsTrainingLoading(true);
    setHasSavedCurrentModule(false);
    const result = await generateTrainingModule(selectedTopic, 1, trainingRole);
    setTrainingContent(result.text);
    setTrainingSources(result.sources);
    setIsSmartSuggesting(false);
    setIsTrainingLoading(false);
  };

  const handleSaveTraining = () => {
    if (!trainingContent || !trainingTopic || hasSavedCurrentModule) return;
    const newModule: StoredTrainingModule = {
      id: Date.now().toString(),
      topic: `${trainingTopic} (${trainingRole})`,
      targetAudience: trainingRole,
      content: trainingContent,
      generatedDate: new Date().toLocaleDateString(),
      timestamp: Date.now()
    };
    setSavedTraining(prev => [newModule, ...prev]);
    setHasSavedCurrentModule(true);
  };

  const handleFetchBP = async () => {
    setIsBpLoading(true);
    const result = await fetchBestPractices(bpTopic);
    setBpContent(result);
    setIsBpLoading(false);
  };

  const handleGenerateWeeklyTip = async () => {
    setIsTipLoading(true);
    const content = await generateWeeklyTip(weeklyTips);
    const newTip: WeeklyTip = { id: Date.now().toString(), timestamp: Date.now(), weekDate: new Date().toLocaleDateString(), topic: "Weekly Focus", content, isAutoGenerated: false };
    setWeeklyTips(prev => [newTip, ...prev]);
    setIsTipLoading(false);
    setShowNewTipAlert(newTip);
  };

  const handleAddKbDocument = () => {
    if (!newDocTitle || !newDocContent) return;
    const newDoc: KnowledgeDocument = { id: Date.now().toString(), title: newDocTitle, content: newDocContent, dateAdded: new Date().toLocaleDateString() };
    setKnowledgeBase(prev => [...prev, newDoc]);
    setNewDocTitle(''); setNewDocContent('');
    setShowKbModal(false);
  };

  const renderTrainingView = () => {
    return (
      <div className="flex flex-col h-[calc(100vh-8rem)] lg:h-[calc(100vh-6rem)] max-w-7xl mx-auto w-full gap-6">
        <div className="flex flex-col lg:grid lg:grid-cols-12 gap-6 flex-1 min-h-0">
          <div className="lg:col-span-4 flex flex-col gap-6 overflow-hidden">
            <div className="bg-[#1b2537] p-8 rounded-[2.5rem] border border-slate-700/50 shadow-lg shrink-0 overflow-visible z-[100]">
              <div className="flex justify-between items-center mb-6">
                <div className="flex flex-col">
                  <h2 className="text-2xl font-bold text-white flex items-center gap-3"><BookOpen size={28} className="text-emerald-400" /> Intel Engine</h2>
                  <p className="text-[10px] font-bold text-slate-500 mt-1 flex items-center gap-1.5"><Sparkles size={10} className="text-blue-400"/> PICTORIAL CORE ACTIVE</p>
                </div>
                <button onClick={handleSmartAutoGenerate} disabled={isSmartSuggesting || isTrainingLoading} className="p-3 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 rounded-2xl transition-all">
                  {isSmartSuggesting ? <RefreshCw className="animate-spin" size={20} /> : <Wand2 size={20} />}
                </button>
              </div>
              
              <div className="space-y-4 relative" ref={topicDropdownRef}>
                <div className="space-y-1">
                  <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Domain Search</label>
                  <div className="relative group/input">
                    <input 
                      value={trainingTopic} 
                      onChange={(e) => { setTrainingTopic(e.target.value); setIsTopicSearchFocused(true); }} 
                      onFocus={() => setIsTopicSearchFocused(true)}
                      onKeyDown={(e) => e.key === 'Enter' && trainingTopic && handleGenerateTraining()}
                      placeholder={placeholderTopic} 
                      className="w-full bg-slate-900/50 border border-slate-700/50 rounded-2xl px-5 py-3.5 text-white focus:border-blue-500/50 outline-none text-base transition-all pr-14" 
                    />
                    <button onClick={handleGenerateTraining} disabled={!trainingTopic || isTrainingLoading} className="absolute right-3 top-1/2 -translate-y-1/2 p-2.5 text-slate-500 hover:text-blue-400 transition-all">
                      <Search size={22} />
                    </button>
                  </div>

                  {isTopicSearchFocused && (
                    <div className="absolute z-[100] left-0 right-0 mt-3 bg-[#0a1222] border border-slate-700 rounded-3xl shadow-[0_30px_90px_rgba(0,0,0,0.9)] overflow-hidden animate-in fade-in zoom-in duration-200 origin-top flex flex-col max-h-[350px]">
                      <div className="p-3 border-b border-slate-800 bg-slate-900/40 flex justify-between items-center shrink-0">
                        <span className="text-[9px] font-black text-slate-500 uppercase tracking-[0.2em]">Keyword-Rich Index</span>
                      </div>
                      <div className="overflow-y-auto scrollbar-hide py-1">
                        {filteredTopics.length > 0 ? filteredTopics.map(t => (
                          <button key={t} onClick={() => { setTrainingTopic(t); setIsTopicSearchFocused(false); }} className="w-full text-left px-5 py-3.5 hover:bg-slate-800/60 text-sm text-slate-300 transition-colors flex items-center gap-4 group border-b border-slate-800/20 last:border-none">
                            <div className="w-1.5 h-1.5 rounded-full bg-slate-700 group-hover:bg-emerald-400 transition-colors shrink-0"></div>
                            <span className="truncate flex-1">{t}</span>
                          </button>
                        )) : (
                          <div className="px-5 py-8 text-center text-slate-500 italic text-xs flex flex-col items-center gap-3">
                            <Wand2 size={24} className="opacity-20" />
                            <p>AI will research & synthesize this custom domain.</p>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Training Level</label>
                  <div className="flex gap-1.5 bg-slate-900/40 p-1 rounded-2xl border border-slate-700/50">
                    {[1, 2, 3].map(w => (
                      <button 
                        key={w} 
                        onClick={() => setTrainingWeek(w)} 
                        className={`flex-1 py-2.5 rounded-xl font-bold text-xs transition-all ${trainingWeek === w ? 'bg-blue-600 text-white shadow-lg' : 'text-slate-500 hover:text-slate-300'}`}
                      >
                        Week {w}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1" ref={roleDropdownRef}>
                  <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Target Role Focus</label>
                  <div className="relative">
                    <button 
                      onClick={() => setIsRoleDropdownOpen(!isRoleDropdownOpen)}
                      className="w-full flex items-center justify-between px-5 py-3.5 bg-slate-900/40 border border-slate-700/50 rounded-2xl text-white font-bold text-sm hover:border-blue-500/50 transition-all outline-none"
                    >
                      <span>{trainingRole}</span>
                      <ChevronDown size={18} className={`text-slate-500 transition-transform duration-300 ${isRoleDropdownOpen ? 'rotate-180' : ''}`} />
                    </button>
                    
                    {isRoleDropdownOpen && (
                      <div className="absolute z-[110] left-0 right-0 mt-3 bg-[#0a1222] border border-slate-700 rounded-3xl shadow-[0_30px_90px_rgba(0,0,0,0.9)] overflow-hidden animate-in fade-in zoom-in duration-200 origin-top flex flex-col">
                        {[SecurityRole.GUARD, SecurityRole.SUPERVISOR, SecurityRole.GEN_SUPERVISOR].map(role => (
                          <button 
                            key={role} 
                            onClick={() => { setTrainingRole(role); setIsRoleDropdownOpen(false); }} 
                            className={`w-full text-left px-5 py-4 hover:bg-slate-800/60 text-sm font-bold transition-colors flex items-center justify-between group border-b border-slate-800/20 last:border-none ${trainingRole === role ? 'text-blue-400 bg-blue-500/5' : 'text-slate-300'}`}
                          >
                            <span>{role}</span>
                            {trainingRole === role && <Check size={16} className="text-blue-400" />}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                <button onClick={handleGenerateTraining} disabled={isTrainingLoading || !trainingTopic} className="w-full bg-blue-600 hover:bg-blue-700 py-4 rounded-2xl font-bold text-white transition-all shadow-lg text-lg active:scale-[0.98] flex items-center justify-center gap-3">
                  {isTrainingLoading ? <RefreshCw className="animate-spin" size={20} /> : <Sparkles size={20} />}
                  {isTrainingLoading ? 'Synthesizing...' : 'Deploy Pictorial Module'}
                </button>
              </div>
            </div>
            
            <div className="bg-[#1b2537] rounded-[2.5rem] border border-slate-700/50 flex-1 flex flex-col overflow-hidden shadow-lg">
              <div className="p-5 border-b border-slate-700/50 bg-slate-900/40">
                <h3 className="text-xs font-black text-slate-400 uppercase tracking-[0.2em] flex items-center gap-2"><Database size={16} className="text-blue-400"/> Library</h3>
              </div>
              <div className="flex-1 overflow-y-auto p-4 scrollbar-hide space-y-3">
                {trainingCategory === null ? (
                  Object.keys(SECURITY_TRAINING_DB).map(cat => (
                    <button key={cat} onClick={() => setTrainingCategory(cat)} className="w-full p-4 rounded-2xl bg-slate-800/40 border border-slate-700/30 hover:border-emerald-500/30 hover:bg-slate-800 transition-all flex items-center justify-between group">
                      <span className="text-sm font-bold text-slate-200">{cat}</span>
                      <ChevronRight size={16} className="text-slate-600 group-hover:text-emerald-400" />
                    </button>
                  ))
                ) : (
                  <div className="space-y-2">
                    <button onClick={() => setTrainingCategory(null)} className="flex items-center gap-2 text-[10px] font-black text-blue-400 uppercase tracking-widest mb-3">
                      <ChevronLeft size={14}/> Back
                    </button>
                    {(SECURITY_TRAINING_DB as any)[trainingCategory].map((topic: string) => (
                      <button key={topic} onClick={() => setTrainingTopic(topic)} className="w-full text-left p-3.5 rounded-xl bg-slate-900/40 border border-slate-800/60 text-xs font-semibold text-slate-400 hover:text-white transition-all">
                        {topic}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
          
          <div className="lg:col-span-8 flex flex-col gap-6 overflow-hidden">
            <div className="bg-[#1b2537] rounded-[2.5rem] border border-slate-700/50 overflow-hidden shadow-2xl flex flex-col flex-1">
              <div className="p-6 bg-slate-900/40 border-b border-slate-700/50 flex justify-between items-center">
                <div className="flex items-center gap-3">
                  <ShieldCheck size={22} className="text-emerald-400" />
                  <h3 className="font-bold text-white text-lg">Pictorial Tactical Brief</h3>
                </div>
                {trainingContent && (
                  <div className="flex gap-2">
                    <button 
                      onClick={handleSaveTraining} 
                      disabled={hasSavedCurrentModule}
                      className={`flex items-center gap-2 px-6 py-2.5 rounded-xl transition-all font-bold text-sm border shadow-lg ${hasSavedCurrentModule ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40 cursor-default' : 'bg-emerald-600 hover:bg-emerald-700 text-white border-emerald-500 shadow-emerald-900/20 active:scale-95'}`}
                    >
                      {hasSavedCurrentModule ? <Check size={18}/> : <Save size={18}/>}
                      {hasSavedCurrentModule ? 'Module Archived' : 'Save Module'}
                    </button>
                    <ShareButton content={trainingContent} title={trainingTopic} />
                  </div>
                )}
              </div>
              <div className="flex-1 p-8 overflow-y-auto bg-slate-900/10 scrollbar-hide">
                {trainingContent ? (
                  <div className="space-y-10">
                    <MarkdownRenderer content={trainingContent} />
                    <div className="bg-emerald-500/10 border border-emerald-500/20 p-6 rounded-[2rem] flex items-center gap-5 mt-10">
                        <Target className="text-emerald-400 shrink-0" size={32} />
                        <div>
                          <p className="text-[12px] font-black text-emerald-300 uppercase tracking-widest mb-1">Tactical Guidance Sync</p>
                          <p className="text-[11px] font-medium text-emerald-100/70">The Visual Guides above are generated dynamically via Nano Banana Core to provide pictorial context to each operational requirement. Ensure field teams study the posture and positioning carefully.</p>
                        </div>
                    </div>
                    {trainingSources && (
                      <div className="pt-8 border-t border-slate-800/50 grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {trainingSources.map((s, idx) => (
                          <a key={idx} href={s.url} target="_blank" rel="noreferrer" className="flex items-center gap-3 p-3 bg-slate-900/40 border border-slate-800 rounded-xl hover:bg-slate-800 transition-all group">
                            <ExternalLink size={14} className="text-slate-600 group-hover:text-blue-400"/>
                            <span className="text-[10px] font-bold text-slate-400 group-hover:text-white line-clamp-1">{s.title}</span>
                          </a>
                        ))}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="h-full flex flex-col items-center justify-center text-slate-700 text-center max-w-sm mx-auto gap-6 opacity-30">
                    <BookOpen size={64} strokeWidth={1} />
                    <p className="text-lg font-bold">Select a domain or search for a specific security topic to deploy tactical pictorial training.</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  };

  const renderBestPractices = () => (
    <div className="flex flex-col h-full max-w-5xl mx-auto w-full space-y-8">
      <div className="bg-[#1b2537] p-10 rounded-[2.5rem] border border-slate-700/50 shadow-lg flex flex-col md:flex-row gap-8 items-center">
        <div className="flex-1 space-y-2">
          <h2 className="text-3xl font-black text-white flex items-center gap-4"><Globe className="text-blue-400" size={32} /> Global Intelligence</h2>
          <p className="text-slate-400 text-lg">Synthesizing real-time security standards and fresh tactical trends.</p>
        </div>
        <div className="w-full md:w-96 flex gap-3">
          <input 
            value={bpTopic} 
            onChange={(e) => setBpTopic(e.target.value)} 
            placeholder="Search specific trend..." 
            className="flex-1 bg-slate-900/60 border border-slate-700 rounded-2xl px-5 py-4 text-white focus:outline-none focus:border-blue-500 transition-all font-medium" 
          />
          <button onClick={handleFetchBP} disabled={isBpLoading} className="bg-blue-600 hover:bg-blue-700 p-4 rounded-2xl shadow-lg transition-all active:scale-95">
            {isBpLoading ? <RefreshCw className="animate-spin" size={24} /> : <Search size={24} />}
          </button>
        </div>
      </div>

      <div className="flex-1 bg-[#1b2537] rounded-[2.5rem] border border-slate-700/50 shadow-2xl overflow-hidden flex flex-col">
        <div className="p-6 bg-slate-900/40 border-b border-slate-700/50 flex justify-between items-center">
          <div className="flex items-center gap-3">
            <ShieldCheck className="text-emerald-400" />
            <h3 className="font-bold text-white text-lg">Autonomous Trend Brief</h3>
          </div>
          {bpContent && <ShareButton content={bpContent.text} title="Global Security Trend" />}
        </div>
        <div className="flex-1 p-10 overflow-y-auto scrollbar-hide bg-slate-900/5">
          {isBpLoading ? (
            <div className="flex flex-col items-center justify-center h-full gap-6 animate-pulse">
              <div className="w-16 h-16 bg-blue-500/20 rounded-full flex items-center justify-center"><Globe className="text-blue-500" size={32}/></div>
              <p className="text-slate-500 font-bold uppercase tracking-widest text-xs">Accessing Global Intelligence Hub...</p>
            </div>
          ) : bpContent ? (
            <div className="space-y-12 pb-10">
              <MarkdownRenderer content={bpContent.text} />
              {bpContent.sources && bpContent.sources.length > 0 && (
                <div className="pt-8 border-t border-slate-800/50 grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {bpContent.sources.map((s, idx) => (
                    <a key={idx} href={s.url} target="_blank" rel="noreferrer" className="flex items-center gap-3 p-3 bg-slate-900/40 border border-slate-800 rounded-xl hover:bg-slate-800 transition-all group">
                      <ExternalLink size={14} className="text-slate-600 group-hover:text-blue-400"/>
                      <span className="text-[10px] font-bold text-slate-400 group-hover:text-white line-clamp-1">{s.title}</span>
                    </a>
                  ))}
                </div>
              )}
              <div className="flex items-center gap-4 p-5 bg-blue-500/5 border border-blue-500/10 rounded-3xl">
                <RefreshCw size={24} className="text-blue-400 opacity-50" />
                <p className="text-xs text-slate-400 font-medium italic">Trend briefings are automatically refreshed with diverse tactical intel each time the vault is initialized. Source verification links provided for executive review.</p>
              </div>
            </div>
          ) : (
            <div className="h-full flex flex-col items-center justify-center text-slate-700 text-center max-w-sm mx-auto gap-6 opacity-30">
              <Globe size={64} strokeWidth={1}/>
              <p className="text-lg font-bold">Synchronizing Global Intelligence...</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );

  const renderToolkit = () => {
    const searchLower = toolkitSearch.toLowerCase();
    
    const filteredStatic = STATIC_TEMPLATES.filter(tmpl => 
      tmpl.title.toLowerCase().includes(searchLower) || 
      tmpl.description.toLowerCase().includes(searchLower)
    );
    
    const filteredSaved = savedTraining.filter(mod => 
      mod.topic.toLowerCase().includes(searchLower)
    );

    return (
      <div className="max-w-6xl mx-auto space-y-10">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
          <div className="space-y-2">
            <h2 className="text-3xl font-black text-white">Operations Vault</h2>
            <p className="text-slate-400">Ready-to-deploy SOPs and tactical templates.</p>
          </div>
          
          <div className="relative w-full md:w-80 group">
            <div className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 group-focus-within:text-blue-400 transition-colors">
              <Search size={20} />
            </div>
            <input 
              value={toolkitSearch}
              onChange={(e) => setToolkitSearch(e.target.value)}
              placeholder="Search SOPs or modules..."
              className="w-full bg-slate-800/40 border border-slate-700 rounded-2xl pl-12 pr-6 py-4 text-white focus:outline-none focus:border-blue-500/50 focus:bg-slate-800/60 transition-all font-medium placeholder:text-slate-600"
            />
            {toolkitSearch && (
              <button 
                onClick={() => setToolkitSearch('')}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white transition-colors"
              >
                <XCircle size={18} />
              </button>
            )}
          </div>
        </div>

        {filteredStatic.length === 0 && filteredSaved.length === 0 ? (
          <div className="bg-[#1b2537] rounded-[2.5rem] border border-slate-800 border-dashed p-20 flex flex-col items-center text-center gap-6 animate-in fade-in">
            <div className="w-20 h-20 bg-slate-800/50 rounded-full flex items-center justify-center">
              <Search size={32} className="text-slate-600" />
            </div>
            <div className="space-y-2">
              <h3 className="text-xl font-bold text-slate-300">No matches found</h3>
              <p className="text-slate-500 max-w-xs">Adjust your search query to find relevant operational assets or training modules.</p>
            </div>
            <button 
              onClick={() => setToolkitSearch('')}
              className="px-6 py-3 bg-blue-600/10 text-blue-400 rounded-xl font-bold text-sm hover:bg-blue-600/20 transition-all"
            >
              Clear Search
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
            {filteredStatic.map((tmpl) => (
              <div key={tmpl.id} className="bg-[#1b2537] p-8 rounded-[2.5rem] border border-slate-700/50 hover:bg-slate-800/80 transition-all group shadow-lg flex flex-col h-full">
                <div className="w-14 h-14 bg-blue-500/10 rounded-2xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform text-blue-400">
                  <FileText size={28} />
                </div>
                <h3 className="text-xl font-bold text-white mb-3">{tmpl.title}</h3>
                <p className="text-slate-400 text-sm mb-8 flex-1">{tmpl.description}</p>
                <div className="flex gap-3">
                  <button onClick={() => { navigator.clipboard.writeText(tmpl.content); alert('Copied to clipboard'); }} className="flex-1 py-3 bg-slate-800 hover:bg-slate-700 rounded-xl text-xs font-bold text-slate-300 border border-slate-700 flex items-center justify-center gap-2">
                    <Copy size={14}/> Copy SOP
                  </button>
                  <ShareButton content={tmpl.content} title={tmpl.title} />
                </div>
              </div>
            ))}
            {filteredSaved.map((mod) => (
              <div key={mod.id} className="bg-[#1b2537] p-8 rounded-[2.5rem] border border-emerald-500/10 hover:bg-slate-800/80 transition-all group shadow-lg flex flex-col h-full relative overflow-hidden">
                <div className="absolute top-0 right-0 p-6 opacity-5"><Sparkles size={100} /></div>
                <div className="w-14 h-14 bg-emerald-500/10 rounded-2xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform text-emerald-400">
                  <BookOpen size={28} />
                </div>
                <h3 className="text-xl font-bold text-white mb-3 line-clamp-1">{mod.topic}</h3>
                <p className="text-slate-400 text-[10px] font-black uppercase tracking-widest mb-6">Generated on {mod.generatedDate}</p>
                <div className="flex gap-3 mt-auto">
                  <button onClick={() => { setTrainingTopic(mod.topic); setTrainingContent(mod.content); setCurrentView(View.TRAINING); }} className="flex-1 py-3 bg-emerald-500/10 hover:bg-emerald-500/20 rounded-xl text-xs font-bold text-emerald-400 border border-emerald-500/20 flex items-center justify-center gap-2">
                    <Eye size={14}/> View Module
                  </button>
                  <ShareButton content={mod.content} title={mod.topic} />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  };

  const renderDashboard = () => (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div className="relative overflow-hidden bg-gradient-to-br from-[#21439c] to-[#122b6a] border border-blue-500/20 rounded-[2.5rem] p-12 text-white shadow-2xl">
        <div className="relative z-10">
          <h2 className="text-4xl font-bold mb-4 tracking-tight">Intelligence Control Hub</h2>
          <p className="text-blue-100/90 text-xl leading-relaxed mb-10 max-w-2xl">AntiRisk Global Core is managing site progression. ISO 18788 and ASIS standards synchronization complete.</p>
          <div className="flex gap-4">
            <button onClick={() => setCurrentView(View.ADVISOR)} className="px-8 py-4 bg-white text-blue-900 rounded-2xl font-bold text-lg hover:bg-blue-50 transition-all active:scale-95">Executive Consultation</button>
            <button onClick={() => setCurrentView(View.REPORT_ANALYZER)} className="px-8 py-4 bg-blue-600 text-white rounded-2xl font-bold text-lg hover:bg-blue-700 transition-all active:scale-95">Intelligence Logs</button>
          </div>
        </div>
        <div className="absolute top-0 right-0 p-12 opacity-5"><ShieldAlert size={200} /></div>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div onClick={() => setCurrentView(View.TRAINING)} className="bg-[#1b2537] p-8 rounded-[2.5rem] border border-slate-700/40 cursor-pointer hover:bg-slate-800 transition-all group shadow-md">
          <div className="w-14 h-14 bg-emerald-500/10 rounded-2xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform"><BookOpen className="text-emerald-400" size={28} /></div>
          <h3 className="text-2xl font-bold text-white mb-2">Pictorial Training</h3>
          <p className="text-slate-400">Endless domain synthesis with weekly pictorial progression.</p>
        </div>
        <div onClick={() => setCurrentView(View.BEST_PRACTICES)} className="bg-[#1b2537] p-8 rounded-[2.5rem] border border-slate-700/40 cursor-pointer hover:bg-slate-800 transition-all group shadow-md">
          <div className="w-14 h-14 bg-blue-500/10 rounded-2xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform"><Globe className="text-blue-400" size={28} /></div>
          <h3 className="text-2xl font-bold text-white mb-2">Global Standards</h3>
          <p className="text-slate-400">Direct grounding in ASIS and ISO intelligence streams.</p>
        </div>
        <div onClick={() => setCurrentView(View.WEEKLY_TIPS)} className="bg-[#1b2537] p-8 rounded-[2.5rem] border border-slate-700/40 cursor-pointer hover:bg-slate-800 transition-all group shadow-md">
          <div className="w-14 h-14 bg-yellow-500/10 rounded-2xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform"><Lightbulb className="text-yellow-400" size={28} /></div>
          <h3 className="text-2xl font-bold text-white mb-2">Weekly Briefings</h3>
          <p className="text-slate-400">Strategic automated focus points for field leadership.</p>
        </div>
        <div onClick={() => setCurrentView(View.TOOLKIT)} className="bg-[#1b2537] p-8 rounded-[2.5rem] border border-slate-700/40 cursor-pointer hover:bg-slate-800 transition-all group shadow-md">
          <div className="w-14 h-14 bg-purple-500/10 rounded-2xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform"><Briefcase className="text-purple-400" size={28} /></div>
          <h3 className="text-2xl font-bold text-white mb-2">Operations Vault</h3>
          <p className="text-slate-400">Deployment templates and tactical operational assets.</p>
        </div>
      </div>
    </div>
  );

  if (appState === 'SPLASH') {
    return (
      <div className="fixed inset-0 bg-[#0a0f1a] flex flex-col items-center justify-center p-8 z-[100]">
        <AntiRiskLogo className="w-32 h-32 mb-12 animate-pulse" light={true} />
        <div className="w-full max-w-xs space-y-6 text-center">
          <div className="h-1 bg-slate-800 rounded-full overflow-hidden">
            <div className="h-full bg-blue-600 shadow-[0_0_15px_#2563eb] transition-all" style={{ width: `${splashProgress}%` }}></div>
          </div>
          <p className="text-[10px] font-black text-blue-400 tracking-[0.4em] uppercase">Pictorial Engine Syncing...</p>
        </div>
      </div>
    );
  }

  if (appState === 'PIN_ENTRY' || appState === 'PIN_SETUP') {
    return (
      <div className="fixed inset-0 bg-[#0a0f1a] flex flex-col items-center justify-center p-6 z-[100]">
        <AntiRiskLogo className="w-20 h-20 mb-8" />
        <h2 className="text-2xl font-bold text-white mb-4 tracking-tight">{appState === 'PIN_SETUP' ? 'Create Secure PIN' : 'Intelligence Vault Access'}</h2>
        <div className="flex gap-5 mb-12">
          {[...Array(4)].map((_, i) => <div key={i} className={`w-4 h-4 rounded-full border-2 transition-all ${pinInput.length > i ? (isPinError ? 'bg-red-500 border-red-500' : 'bg-blue-500 border-blue-500 shadow-[0_0_10px_#3b82f6]') : 'border-slate-800'}`} />)}
        </div>
        <div className="grid grid-cols-3 gap-5 w-full max-w-xs">
          {[1,2,3,4,5,6,7,8,9,0].map(num => <button key={num} onClick={() => handlePinDigit(num.toString())} className="aspect-square bg-slate-800/30 border border-slate-800/50 rounded-2xl text-2xl font-bold text-white active:scale-90 transition-all shadow-inner hover:bg-slate-800/60">{num}</button>)}
          <button onClick={() => setPinInput('')} className="aspect-square bg-slate-800/30 border border-slate-800/50 rounded-2xl flex items-center justify-center text-red-500 hover:bg-red-900/10"><Trash2 size={24} /></button>
        </div>
      </div>
    );
  }

  if (appState === 'KEY_SELECT') {
    return (
      <div className="fixed inset-0 bg-[#0a0f1a] flex flex-col items-center justify-center p-6 z-[100] text-center">
        <div className="w-24 h-24 bg-blue-500/10 rounded-full flex items-center justify-center mb-8 animate-in zoom-in">
          <Key className="text-blue-500" size={48} />
        </div>
        <h2 className="text-3xl font-bold text-white mb-4">API Quota Resolved</h2>
        <p className="text-slate-400 max-w-md mb-10 text-lg leading-relaxed">
          To provide high-definition pictorial training and pro-level advisory, we require a personal billing project. Please select a paid API key from your project to proceed.
        </p>
        <button 
          onClick={handleOpenKeySelection}
          className="bg-blue-600 hover:bg-blue-700 px-10 py-5 rounded-2xl font-bold text-white text-xl shadow-xl shadow-blue-900/40 active:scale-95 transition-all mb-6"
        >
          Select Billed API Key
        </button>
        <p className="text-xs text-slate-500">
          For more information, visit the <a href="https://ai.google.dev/gemini-api/docs/billing" target="_blank" className="text-blue-400 underline">billing documentation</a>.
        </p>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-[#0a0f1a] text-slate-100">
      <Navigation currentView={currentView} setView={setCurrentView} isMobileMenuOpen={isMobileMenuOpen} closeMobileMenu={() => setIsMobileMenuOpen(false)} onOpenSettings={() => setShowSettings(true)} />
      <main className="flex-1 flex flex-col h-screen overflow-hidden relative">
        <div className="lg:hidden p-6 border-b border-slate-800/40 flex justify-between items-center bg-[#0a0f1a]/95 backdrop-blur-md z-20">
          <div className="flex items-center gap-3">
            <AntiRiskLogo className="w-8 h-8" />
            <h1 className="font-bold text-2xl text-white">AntiRisk Global</h1>
          </div>
          <button onClick={() => setIsMobileMenuOpen(true)} className="p-2 text-white bg-slate-800/50 rounded-xl"><Menu size={32} /></button>
        </div>
        <div className="flex-1 overflow-y-auto p-4 sm:p-12 scrollbar-hide">
          {currentView === View.DASHBOARD && renderDashboard()}
          {currentView === View.TRAINING && renderTrainingView()}
          {currentView === View.BEST_PRACTICES && renderBestPractices()}
          {currentView === View.TOOLKIT && renderToolkit()}
          {currentView === View.ADVISOR && (
            <div className="flex flex-col h-full max-w-4xl mx-auto bg-slate-800/50 rounded-3xl border border-slate-700/50 overflow-hidden shadow-xl">
               <div className="p-6 border-b border-slate-700/50 bg-slate-900/40 flex flex-col gap-6">
                 <div className="flex justify-between items-center">
                   <h2 className="font-bold text-white flex items-center gap-3"><ShieldAlert className="text-blue-400" size={24} /> Strategic Advisor</h2>
                   <button onClick={() => setShowKbModal(true)} className="text-[10px] font-black text-blue-400 bg-blue-400/10 px-4 py-2 rounded-xl uppercase tracking-widest hover:bg-blue-400/20 transition-all">Knowledge Archive</button>
                 </div>
                 
                 <div className="flex gap-2 p-1 bg-slate-900/60 rounded-2xl border border-slate-800 w-fit">
                    <button 
                      onClick={() => setAdvisorViewMode('CHAT')} 
                      className={`px-6 py-2.5 rounded-xl font-bold text-xs transition-all ${advisorViewMode === 'CHAT' ? 'bg-blue-600 text-white shadow-lg' : 'text-slate-500 hover:text-slate-300'}`}
                    >
                      Consultation
                    </button>
                    <button 
                      onClick={() => setAdvisorViewMode('PINNED')} 
                      className={`px-6 py-2.5 rounded-xl font-bold text-xs transition-all flex items-center gap-2 ${advisorViewMode === 'PINNED' ? 'bg-blue-600 text-white shadow-lg' : 'text-slate-500 hover:text-slate-300'}`}
                    >
                      Pinned Briefs {pinnedMessages.length > 0 && <span className="bg-slate-900/50 px-2 py-0.5 rounded-md text-[10px]">{pinnedMessages.length}</span>}
                    </button>
                 </div>
               </div>

               {advisorViewMode === 'CHAT' ? (
                 <>
                   <div className="flex-1 overflow-y-auto p-6 space-y-6 scrollbar-hide">
                     {messages.map((msg, idx) => (
                       <div key={msg.id} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                         <div className={`group relative max-w-[85%] p-5 rounded-2xl ${msg.role === 'user' ? 'bg-blue-600 text-white rounded-br-none' : 'bg-slate-800 text-slate-100 rounded-bl-none border border-slate-700'}`}>
                           {msg.role === 'model' && (
                             <button 
                               onClick={() => togglePinMessage(msg.id)}
                               className={`absolute -right-10 top-2 p-2 rounded-lg transition-all opacity-0 group-hover:opacity-100 ${msg.isPinned ? 'text-yellow-400' : 'text-slate-600 hover:text-slate-400'}`}
                               title={msg.isPinned ? "Unpin from Vault" : "Pin to Vault"}
                             >
                               {msg.isPinned ? <BookmarkCheck size={20} /> : <Bookmark size={20} />}
                             </button>
                           )}
                           <MarkdownRenderer content={msg.text} />
                           {msg.role === 'model' && isAdvisorThinking && idx === messages.length - 1 && (
                             <div className="mt-4 flex items-center gap-2 text-[10px] font-black text-blue-400 uppercase tracking-widest animate-pulse">
                               <RefreshCw size={10} className="animate-spin" /> Streaming Intelligence...
                             </div>
                           )}
                           {msg.isPinned && msg.role === 'model' && (
                             <div className="mt-3 pt-3 border-t border-slate-700 flex items-center gap-2 text-[10px] font-bold text-yellow-500/60 uppercase tracking-widest">
                               <Pin size={10} /> Secured in Pinned Vault
                             </div>
                           )}
                         </div>
                       </div>
                     ))}
                     <div ref={chatEndRef} />
                   </div>
                   <div className="p-6 border-t border-slate-700/50 flex gap-3 bg-slate-900/20">
                     <input value={inputMessage} onChange={(e) => setInputMessage(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()} placeholder="Consult strategic intel..." className="flex-1 bg-slate-900/50 border border-slate-700 rounded-2xl px-6 py-4 text-white focus:outline-none focus:border-blue-500 transition-colors disabled:opacity-50" disabled={isAdvisorThinking} />
                     <button onClick={handleSendMessage} disabled={!inputMessage.trim() || isAdvisorThinking} className="bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white p-4 rounded-2xl shadow-lg flex items-center justify-center transition-all"><Send size={24} /></button>
                   </div>
                 </>
               ) : (
                 <div className="flex-1 overflow-y-auto p-10 space-y-8 scrollbar-hide">
                   {pinnedMessages.length > 0 ? (
                     pinnedMessages.map(msg => (
                       <div key={msg.id} className="bg-[#1b2537] rounded-[2rem] border border-slate-700/50 overflow-hidden shadow-lg animate-in fade-in slide-in-from-bottom-4">
                         <div className="p-6 bg-slate-900/40 border-b border-slate-700/50 flex justify-between items-center">
                           <div className="flex items-center gap-3">
                             <div className="p-2 bg-yellow-500/10 rounded-xl text-yellow-400">
                               <ShieldCheck size={18} />
                             </div>
                             <div>
                               <h3 className="text-sm font-bold text-white">Strategic Intel Brief</h3>
                               <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">{new Date(msg.timestamp).toLocaleString()}</p>
                             </div>
                           </div>
                           <div className="flex gap-2">
                             <button 
                               onClick={() => togglePinMessage(msg.id)}
                               className="p-2.5 bg-slate-800 hover:bg-slate-700 rounded-xl text-red-400 transition-all border border-slate-700"
                               title="Remove from Pinned Briefs"
                             >
                               <PinOff size={18} />
                             </button>
                             <ShareButton content={msg.text} title="Secured Intelligence Brief" />
                           </div>
                         </div>
                         <div className="p-8">
                           <MarkdownRenderer content={msg.text} />
                         </div>
                       </div>
                     ))
                   ) : (
                     <div className="h-full flex flex-col items-center justify-center text-slate-700 text-center max-w-sm mx-auto gap-6 opacity-30 mt-20">
                       <Bookmark size={64} strokeWidth={1} />
                       <p className="text-lg font-bold">No pinned briefs found. Pin critical intelligence during your consultation to save them here.</p>
                       <button 
                        onClick={() => setAdvisorViewMode('CHAT')}
                        className="px-8 py-3 bg-blue-600 text-white rounded-2xl font-bold text-sm hover:bg-blue-700 transition-all opacity-100"
                       >
                         Start Consultation
                       </button>
                     </div>
                   )}
                 </div>
               )}
            </div>
          )}
          {currentView === View.REPORT_ANALYZER && (
             <div className="flex flex-col h-[calc(100vh-8rem)] lg:h-[calc(100vh-6rem)] max-w-6xl mx-auto w-full space-y-6">
               <div className="flex gap-2 p-1 bg-slate-800/50 rounded-2xl border border-slate-700/50 w-fit mx-auto">
                 <button onClick={() => setAnalyzerTab('DAILY')} className={`px-8 py-3 rounded-xl font-bold transition-all text-sm ${analyzerTab === 'DAILY' ? 'bg-blue-600 text-white shadow-lg' : 'bg-transparent text-slate-400 hover:text-white'}`}>Shift Analysis</button>
                 <button onClick={() => setAnalyzerTab('PATROL')} className={`px-8 py-3 rounded-xl font-bold transition-all text-sm ${analyzerTab === 'PATROL' ? 'bg-blue-600 text-white shadow-lg' : 'bg-transparent text-slate-400 hover:text-white'}`}>Patrol Strategy</button>
               </div>
               <div className="flex-1 flex flex-col lg:grid lg:grid-cols-2 gap-6 min-h-0">
                 <div className="bg-[#1b2537] p-8 rounded-[2.5rem] border border-slate-700/50 flex flex-col shadow-lg">
                    <h3 className="text-xl font-bold text-white mb-6 flex items-center gap-3"><FileText className="text-blue-400" /> Dispatch Log Intake</h3>
                    {analyzerTab === 'PATROL' ? (
                       <div className="flex-1 flex flex-col gap-6">
                         <IncidentChart reports={storedReports} />
                         <div className="p-6 bg-slate-900/30 rounded-2xl border border-dashed border-slate-700 text-center gap-4 flex flex-col items-center justify-center flex-1">
                           <Map className="text-blue-400 opacity-20" size={48} />
                           <p className="text-xs text-slate-400 max-w-[200px]">Optimizing routes based on {storedReports.length} past incidents.</p>
                           <button onClick={handleAnalyzePatrols} className="w-full bg-blue-600 py-4 rounded-2xl font-bold">Recalculate Routes</button>
                         </div>
                       </div>
                    ) : (
                      <>
                        <textarea value={reportText} onChange={(e) => setReportText(e.target.value)} className="flex-1 bg-slate-900/50 border border-slate-700 rounded-2xl p-6 text-white focus:outline-none focus:border-blue-500 resize-none" placeholder="Paste daily dispatch logs..." />
                        <button onClick={handleAnalyzeReport} disabled={isAnalyzing || !reportText} className="mt-6 bg-blue-600 py-4 rounded-2xl font-bold text-white">{isAnalyzing ? 'Extracting Patterns...' : 'Analyze Shift'}</button>
                      </>
                    )}
                 </div>
                 <div className="bg-[#1b2537] rounded-[2.5rem] border border-slate-700/50 overflow-hidden flex flex-col shadow-xl">
                   <div className="p-6 bg-slate-900/40 border-b border-slate-700/50 flex justify-between items-center">
                     <h3 className="font-bold text-white">Strategic Assessment</h3>
                     {analysisResult && <ShareButton content={analysisResult} title="Security Brief" />}
                   </div>
                   <div className="flex-1 p-8 overflow-y-auto scrollbar-hide">
                     {analysisResult ? <MarkdownRenderer content={analysisResult} /> : <p className="text-center text-slate-600 italic mt-20">Assessments will populate after log intake.</p>}
                   </div>
                 </div>
               </div>
             </div>
          )}
          {currentView === View.WEEKLY_TIPS && (
            <div className="max-w-4xl mx-auto space-y-6 h-full flex flex-col">
              <div className="flex justify-between items-center bg-slate-800/40 p-8 rounded-[2.5rem] border border-slate-700/50 shadow-lg">
                <div><h2 className="text-3xl font-bold text-white mb-2">Weekly Briefings</h2><p className="text-slate-400">Automated strategic directives for the guard force.</p></div>
                <button onClick={handleGenerateWeeklyTip} disabled={isTipLoading} className="bg-yellow-600 hover:bg-yellow-700 px-6 py-4 rounded-2xl font-bold text-white shadow-xl flex items-center gap-2">
                  {isTipLoading ? <RefreshCw className="animate-spin" /> : <Plus />} New Briefing
                </button>
              </div>
              <div className="flex-1 overflow-y-auto bg-slate-800/40 rounded-[2.5rem] border border-slate-700/50 p-10 shadow-inner scrollbar-hide">
                {weeklyTips[0] ? <MarkdownRenderer content={weeklyTips[0].content} /> : <p className="text-center text-slate-600 italic mt-20">No active briefings. Initiate synchronization.</p>}
              </div>
            </div>
          )}
        </div>

        {/* Global Modals */}
        {showKbModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 backdrop-blur-md p-4 animate-in fade-in">
            <div className="bg-[#1b2537] rounded-[3rem] border border-slate-700/50 p-10 w-full max-w-2xl shadow-2xl">
              <div className="flex justify-between items-center mb-10"><h2 className="text-3xl font-bold text-white flex items-center gap-4"><Database className="text-emerald-400" size={32}/> Policy Archives</h2><button onClick={() => setShowKbModal(false)} className="p-2 bg-slate-900/50 rounded-full text-slate-500 hover:text-white transition-colors"><X size={28}/></button></div>
              <div className="space-y-6">
                <input value={newDocTitle} onChange={(e) => setNewDocTitle(e.target.value)} placeholder="Protocol Title..." className="w-full bg-slate-900/50 border border-slate-700/50 p-5 rounded-2xl outline-none text-white focus:border-blue-500 text-lg" />
                <textarea value={newDocContent} onChange={(e) => setNewDocContent(e.target.value)} placeholder="Paste site policy text..." className="w-full bg-slate-900/50 border border-slate-700/50 p-6 rounded-2xl h-64 outline-none resize-none text-white focus:border-blue-500 text-lg" />
                <button onClick={handleAddKbDocument} className="w-full bg-emerald-600 hover:bg-emerald-700 py-5 rounded-2xl font-bold text-xl active:scale-95 transition-all shadow-lg">Upload to Intelligence Core</button>
              </div>
            </div>
          </div>
        )}

        {showSettings && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 backdrop-blur-md p-4 animate-in fade-in">
            <div className="bg-[#1b2537] rounded-[3rem] border border-slate-700/50 p-10 w-full max-w-xl shadow-2xl">
              <div className="flex justify-between items-center mb-8">
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-blue-500/10 rounded-2xl text-blue-400">
                    <User size={28} />
                  </div>
                  <div>
                    <h2 className="text-2xl font-bold text-white">CEO Profile</h2>
                    <p className="text-xs font-black text-slate-500 uppercase tracking-widest mt-1">Authorized Executive Access Only</p>
                  </div>
                </div>
                <button onClick={() => setShowSettings(false)} className="p-2 bg-slate-900/50 rounded-full text-slate-500 hover:text-white transition-colors"><X size={28}/></button>
              </div>
              
              <div className="space-y-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Full Strategic Name</label>
                    <div className="relative">
                      <User size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" />
                      <input 
                        value={userProfile.name} 
                        onChange={(e) => setUserProfile({...userProfile, name: e.target.value})} 
                        className="w-full bg-slate-900/50 border border-slate-700 rounded-2xl pl-12 pr-6 py-4 text-white focus:outline-none focus:border-blue-500 transition-all font-medium" 
                      />
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">WhatsApp Mobile</label>
                    <div className="relative">
                      <Phone size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" />
                      <input 
                        value={userProfile.phoneNumber} 
                        onChange={(e) => setUserProfile({...userProfile, phoneNumber: e.target.value})} 
                        placeholder="+234..."
                        className="w-full bg-slate-900/50 border border-slate-700 rounded-2xl pl-12 pr-6 py-4 text-white focus:outline-none focus:border-blue-500 transition-all font-medium" 
                      />
                    </div>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Secure Email Address</label>
                  <div className="relative">
                    <Mail size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" />
                    <input 
                      value={userProfile.email} 
                      onChange={(e) => setUserProfile({...userProfile, email: e.target.value})} 
                      className="w-full bg-slate-900/50 border border-slate-700 rounded-2xl pl-12 pr-6 py-4 text-white focus:outline-none focus:border-blue-500 transition-all font-medium" 
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Preferred Communication Channel</label>
                  <div className="flex gap-4 p-1 bg-slate-900/60 rounded-[1.5rem] border border-slate-700/50">
                    <button 
                      onClick={() => setUserProfile({...userProfile, preferredChannel: 'WhatsApp'})}
                      className={`flex-1 flex items-center justify-center gap-3 py-4 rounded-[1.25rem] font-bold text-sm transition-all ${userProfile.preferredChannel === 'WhatsApp' ? 'bg-emerald-600 text-white shadow-lg' : 'text-slate-500 hover:text-slate-300'}`}
                    >
                      <MessageCircle size={18} /> WhatsApp
                    </button>
                    <button 
                      onClick={() => setUserProfile({...userProfile, preferredChannel: 'Email'})}
                      className={`flex-1 flex items-center justify-center gap-3 py-4 rounded-[1.25rem] font-bold text-sm transition-all ${userProfile.preferredChannel === 'Email' ? 'bg-blue-600 text-white shadow-lg' : 'text-slate-500 hover:text-slate-300'}`}
                    >
                      <Mail size={18} /> Secure Email
                    </button>
                  </div>
                </div>

                <div className="pt-4">
                  <button onClick={() => { setShowSettings(false); alert('Strategic Profile Synchronized'); }} className="w-full bg-blue-600 hover:bg-blue-700 py-5 rounded-2xl font-bold text-lg active:scale-[0.98] transition-all shadow-xl shadow-blue-900/20">
                    Apply Executive Updates
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {showNewTipAlert && (
          <div className="fixed inset-0 z-[110] flex items-center justify-center bg-black/95 backdrop-blur-sm p-4 animate-in fade-in duration-300">
            <div className="bg-[#0a0f1a] rounded-[3rem] border border-yellow-500/30 p-10 w-full max-w-md text-center shadow-2xl animate-in zoom-in">
              <div className="w-20 h-20 bg-yellow-500/10 rounded-[2rem] flex items-center justify-center mx-auto mb-8"><Bell size={40} className="text-yellow-400 animate-bounce" /></div>
              <h2 className="text-3xl font-bold text-white mb-4">Strategic Alert</h2>
              <p className="text-slate-400 mb-10 text-lg">New Weekly Directive Generated. Focus: <br/><span className="text-yellow-400 font-bold">"{showNewTipAlert.topic}"</span></p>
              <button onClick={() => setShowNewTipAlert(null)} className="w-full bg-blue-600 hover:bg-blue-700 py-4 rounded-2xl font-bold text-lg active:scale-95 transition-all">Review Briefing</button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

export default App;
