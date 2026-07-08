// src/components/EvidenceIntelligenceHub.tsx
// ✅ COMPLETE FIX: Async loading + proper state management + vibrant mode

import { useState, useEffect } from 'react';
import { Plus, Edit, Trash2, Sparkles, Brain, FileText, RefreshCw } from 'lucide-react';
import { dataManager } from '../services/dataManager';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../hooks/useToast';
import { categoryColors, statusColors } from '../constants/colors';
import { getVibrantColor, getVibrantGlow, getVibrantOpacity } from '../utils/d3-helpers';
import UnifiedCard from './ui/UnifiedCard';
import StatusDot from './ui/StatusDot';
import Button from './ui/Button';
import BarChart from './charts/BarChart';
import SankeyDiagram from './visualizations/SankeyDiagram';
import InteractiveTimeline from './visualizations/InteractiveTimeline';
import TreeMap from './visualizations/TreeMap';

interface Evidence {
  id: string;
  title: string;
  description: string;
  date: string;
  category: 'technical' | 'coaching' | 'strategic' | 'delivery' | 'leadership';
  priority: 'high' | 'medium' | 'low';
  impact: string;
  source: 'manual' | 'ai-extracted' | 'onenote' | 'slack' | 'gitlab' | 'email' | 'meeting' | 'verbal' | 'google-docs' | 'onenote-generator' | 'historical-import';
  direction: 'about-me' | 'about-them';
  subject: string;
  observer: string;
  person?: string;
  sources?: {
    oneNoteUrl?: string;
    slackThread?: string;
    gitlabMR?: string;
  };
  subjectType?: 'list-person' | 'other-person';
  sourceUrl?: string;
  tags: string[];
  verified: boolean;
  promotionRelevance: number;
}

interface EvidenceIntelligenceHubProps {
  people: Array<{ name: string; category: string }>;
  onUpdate?: () => void;
}

const EvidenceIntelligenceHub = ({ people, onUpdate }: EvidenceIntelligenceHubProps) => {
  const { isDark, isVibrantMode } = useTheme();
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState<'all' | 'manual' | 'ai' | 'stats' | 'flow' | 'timeline' | 'tree'>('all');
  const [evidence, setEvidence] = useState<Evidence[]>([]);
  const [filterCategory, setFilterCategory] = useState('');
  const [filterPerson, setFilterPerson] = useState('');
  const [filterPriority, setFilterPriority] = useState('');
  const [filterDirection, setFilterDirection] = useState(''); // NEW: Direction filter
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingEvidence, setEditingEvidence] = useState<Evidence | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [showTreeMap, setShowTreeMap] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  const [inputText, setInputText] = useState('');
  const [extractedItems, setExtractedItems] = useState<Evidence[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [selectedContext, setSelectedContext] = useState('');
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 30;

  const [newEvidence, setNewEvidence] = useState<Omit<Evidence, 'id'>>({
    title: '',
    description: '',
    date: new Date().toISOString().split('T')[0],
    category: 'technical',
    priority: 'high',
    source: 'manual',
    direction: 'about-them',
    subject: '',
    observer: '',  // ✅ Empty - let smart attribution fill it
    impact: '',
    tags: [],
    verified: false,
    promotionRelevance: 50,
    subjectType: 'list-person'
  });

  // ✅ EVENT-DRIVEN: Listen for evidence-saved event
  useEffect(() => {
    loadEvidence();

    // Listen for evidence save events
    const handleEvidenceSaved = () => {
      console.log('📢 Evidence saved event received, reloading...');
      loadEvidence();
    };

    window.addEventListener('evidence-saved', handleEvidenceSaved);

    return () => {
      window.removeEventListener('evidence-saved', handleEvidenceSaved);
    };
  }, []);

  useEffect(() => { setPage(1); }, [filterCategory, filterPerson, filterPriority, filterDirection, activeTab]);

  const loadEvidence = async () => {
    setIsLoading(true);
    try {
      const evidenceList = await dataManager.getAllEvidence();
      setEvidence(evidenceList as Evidence[]);
      console.log(`✅ Loaded ${evidenceList.length} evidence items from database`);
    } catch (error) {
      console.error('❌ Failed to load evidence:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const addEvidence = async () => {
    if (!newEvidence.title.trim()) {
      toast.warning('Please enter title');
      return;
    }

    if (newEvidence.subjectType === 'list-person' && !newEvidence.subject) {
      toast.warning(newEvidence.direction === 'about-me'
        ? 'Please select who gave you this feedback'
        : 'Please select a person from the list');
      return;
    }
    if (newEvidence.subjectType === 'other-person' && !newEvidence.subject?.trim()) {
      toast.warning(newEvidence.direction === 'about-me'
        ? 'Please enter who gave you this feedback'
        : "Please enter the person's name");
      return;
    }

    try {
      // ✅ SMART ATTRIBUTION: Auto-set observer based on direction (unless manually specified)
      const finalObserver = newEvidence.observer?.trim()
        ? newEvidence.observer.trim()                    // Use manual observer if provided
        : newEvidence.direction === 'about-me'
          ? newEvidence.subject                          // If about me, the subject is who observed
          : 'Nitin Sharma';                              // If about them, I'm the observer

      const finalSubject = newEvidence.direction === 'about-me'
        ? 'Nitin Sharma'       // If about me, I'm the subject
        : newEvidence.subject; // If about them, they're the subject

      // ✅ FIX: Use async version and await completion
      await dataManager.addEvidenceAsync({
        title: newEvidence.title,
        description: newEvidence.description,
        date: newEvidence.date,
        category: newEvidence.category,
        priority: newEvidence.priority,
        impact: newEvidence.impact || 'Not specified',
        source: newEvidence.source,
        direction: newEvidence.direction || 'about-them',
        subject: finalSubject || '',
        observer: finalObserver || 'Nitin Sharma',
        person: newEvidence.subject,
        tags: newEvidence.tags || [],
        verified: newEvidence.verified || false,
        promotionRelevance: newEvidence.promotionRelevance || 50
      });

      resetForm();
      await loadEvidence();
      if (onUpdate) await onUpdate();

      toast.success('Evidence saved successfully!');
    } catch (error) {
      console.error('❌ Failed to add evidence:', error);
      toast.error('Failed to save evidence. Please try again.');
    }
  };

  const updateEvidence = async () => {
    if (!editingEvidence || !editingEvidence.title.trim()) {
      toast.warning('Please enter title');
      return;
    }

    try {
      const { id, ...evidenceWithoutId } = editingEvidence;
      await dataManager.updateEvidenceAsync(id, evidenceWithoutId);

      setEditingEvidence(null);
      await loadEvidence();
      if (onUpdate) await onUpdate();

      toast.success('Evidence updated successfully!');
    } catch (error) {
      console.error('❌ Failed to update evidence:', error);
      toast.error('Failed to update evidence. Please try again.');
    }
  };

  const initiateDelete = (id: string) => {
    setDeleteConfirmId(id);
  };

  const confirmDelete = async () => {
    if (!deleteConfirmId) return;

    try {
      await dataManager.deleteEvidenceAsync(deleteConfirmId);
      setDeleteConfirmId(null);
      await loadEvidence();
      if (onUpdate) await onUpdate();

      toast.success('Evidence deleted successfully!');
    } catch (error) {
      console.error('❌ Failed to delete evidence:', error);
      toast.error('Failed to delete evidence. Please try again.');
    }
  };

  const startEdit = (item: Evidence) => {
    setEditingEvidence(item);
    setActiveTab('manual');
    setShowAddForm(false);
  };

  const resetForm = () => {
    setNewEvidence({
      title: '',
      description: '',
      date: new Date().toISOString().split('T')[0],
      category: 'technical',
      priority: 'high',
      source: 'manual',
      direction: 'about-them',
      subject: '',
      observer: '',  // ✅ Empty - let smart attribution fill it
      impact: '',
      tags: [],
      verified: false,
      promotionRelevance: 50,
      subjectType: 'list-person'
    });
    setShowAddForm(false);
  };

  const processWithAI = () => {
    if (!inputText.trim()) {
      toast.warning('Please paste some text to process');
      return;
    }

    if (!selectedContext) {
      toast.warning('Please select who this is about');
      return;
    }

    setIsProcessing(true);

    setTimeout(() => {
      const extracted = extractEvidenceFromText(inputText, selectedContext);
      setExtractedItems(extracted);
      setIsProcessing(false);
    }, 2000);
  };

  const extractEvidenceFromText = (text: string, person: string): Evidence[] => {
    const items: Evidence[] = [];
    const today = new Date().toISOString().split('T')[0];

    const patterns = [
      { regex: /built|created|developed|implemented|shipped/i, category: 'technical', priority: 'high' },
      { regex: /mentored|coached|helped|taught|guided/i, category: 'coaching', priority: 'medium' },
      { regex: /proposed|identified|suggested|improved|optimized/i, category: 'strategic', priority: 'high' },
      { regex: /delivered|completed|finished|closed|resolved/i, category: 'delivery', priority: 'high' }
    ];

    const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 20);

    sentences.forEach((sentence, idx) => {
      for (const pattern of patterns) {
        if (pattern.regex.test(sentence) && sentence.toLowerCase().includes(person.toLowerCase().split(' ')[0])) {
          items.push({
            id: `extracted-${Date.now()}-${idx}`,
            title: sentence.trim().slice(0, 80),
            description: sentence.trim(),
            category: pattern.category as any,
            priority: pattern.priority as any,
            date: today,
            impact: 'Medium',
            source: 'ai-extracted',
            direction: 'about-them',
            subject: person,
            observer: 'Nitin Dutt Sharma',
            person: person,
            tags: ['ai-extracted'],
            verified: false,
            promotionRelevance: 60,
            subjectType: 'list-person'
          });
          break;
        }
      }
    });

    if (items.length === 0 && sentences.length > 0) {
      items.push({
        id: `extracted-${Date.now()}`,
        title: `Meeting discussion with ${person}`,
        description: sentences[0].trim(),
        category: 'coaching',
        priority: 'medium',
        date: today,
        impact: 'Medium',
        source: 'ai-extracted',
        direction: 'about-them',
        subject: person,
        observer: 'Nitin Dutt Sharma',
        person: person,
        tags: ['ai-extracted'],
        verified: false,
        promotionRelevance: 50,
        subjectType: 'list-person'
      });
    }

    return items;
  };

  const saveExtractedItem = async (item: Evidence) => {
    try {
      const { id, ...itemWithoutId } = item;
      await dataManager.addEvidenceAsync(itemWithoutId);

      setExtractedItems(prev => prev.filter(i => i.id !== item.id));
      await loadEvidence();
      if (onUpdate) await onUpdate();

      toast.success('Evidence item saved!');
    } catch (error) {
      console.error('❌ Failed to save extracted item:', error);
      toast.error('Failed to save. Please try again.');
    }
  };

  const saveAllExtracted = async () => {
    if (extractedItems.length === 0) return;

    try {
      for (const item of extractedItems) {
        const { id, ...itemWithoutId } = item;
        await dataManager.addEvidenceAsync(itemWithoutId);
      }

      const count = extractedItems.length;
      setExtractedItems([]);
      setInputText('');
      await loadEvidence();
      if (onUpdate) await onUpdate();

      toast.success(`Saved ${count} evidence item${count > 1 ? 's' : ''}`);
    } catch (error) {
      console.error('❌ Failed to save all:', error);
      toast.error('Failed to save. Please try again.');
    }
  };

  const discardExtractedItem = (id: string) => {
    setExtractedItems(prev => prev.filter(i => i.id !== id));
  };

  const getPriorityStatus = (priority: string): 'high' | 'medium' | 'low' => {
    if (priority === 'high') return 'high';
    if (priority === 'medium') return 'medium';
    return 'low';
  };

  let filteredEvidence = evidence;

  if (filterCategory) {
    filteredEvidence = filteredEvidence.filter(e => e.category === filterCategory);
  }

  if (filterPerson) {
    filteredEvidence = filteredEvidence.filter(e =>
      e.subject === filterPerson || e.person === filterPerson
    );
  }

  if (filterPriority) {
    filteredEvidence = filteredEvidence.filter(e => e.priority === filterPriority);
  }

  // NEW: Direction filter
  if (filterDirection) {
    if (filterDirection === 'about-me') {
      filteredEvidence = filteredEvidence.filter(e => e.direction === 'about-me' || e.subject === 'Nitin Dutt Sharma');
    } else if (filterDirection === 'about-team') {
      const teamMembers = people.filter(p => p.category === 'team').map(p => p.name);
      filteredEvidence = filteredEvidence.filter(e =>
        e.direction === 'about-them' && teamMembers.includes(e.subject || e.person || '')
      );
    } else if (filterDirection === 'about-others') {
      const teamMembers = people.filter(p => p.category === 'team').map(p => p.name);
      filteredEvidence = filteredEvidence.filter(e =>
        e.direction === 'about-them' && !teamMembers.includes(e.subject || e.person || '') && e.subject !== 'Nitin Dutt Sharma'
      );
    }
  }

  const paginatedEvidence = filteredEvidence.slice(0, page * PAGE_SIZE);
  const hasMore = filteredEvidence.length > page * PAGE_SIZE;

  const stats = {
    total: evidence.length,
    manual: evidence.filter(e => e.source === 'manual').length,
    aiExtracted: evidence.filter(e => e.source === 'ai-extracted' || e.source === 'onenote-generator' || e.source === 'gitlab').length,
    technical: evidence.filter(e => e.category === 'technical').length,
    coaching: evidence.filter(e => e.category === 'coaching').length,
    strategic: evidence.filter(e => e.category === 'strategic').length,
    delivery: evidence.filter(e => e.category === 'delivery').length,
    leadership: evidence.filter(e => e.category === 'leadership').length
  };

  // Prepare visualizations data with vibrant colors
  const categoryBarData = [
    { category: 'Technical', value: stats.technical, color: getVibrantColor(categoryColors.technical, isVibrantMode) },
    { category: 'Coaching', value: stats.coaching, color: getVibrantColor(statusColors.success, isVibrantMode) },
    { category: 'Strategic', value: stats.strategic, color: getVibrantColor(categoryColors.strategic, isVibrantMode) },
    { category: 'Delivery', value: stats.delivery, color: getVibrantColor(statusColors.error, isVibrantMode) },
    { category: 'Leadership', value: stats.leadership, color: getVibrantColor(categoryColors.leadership, isVibrantMode) }
  ];

  const sankeyData = evidence.map(e => ({
    person: e.person || e.subject,
    category: e.category,
    priority: e.priority
  }));

  const timelineEvents = evidence.map(e => ({
    id: e.id,
    date: new Date(e.date),
    title: e.title,
    description: e.description,
    category: e.category,
    priority: e.priority,
    person: e.person || e.subject
  }));

  const getTreeMapData = () => {
    return {
      name: 'All Evidence',
      children: people.map(person => ({
        name: person.name,
        person: person.name,
        children: [
          {
            name: 'Technical',
            category: 'technical',
            value: evidence.filter(e =>
              (e.person === person.name || e.subject === person.name) &&
              e.category === 'technical'
            ).length
          },
          {
            name: 'Coaching',
            category: 'coaching',
            value: evidence.filter(e =>
              (e.person === person.name || e.subject === person.name) &&
              e.category === 'coaching'
            ).length
          },
          {
            name: 'Strategic',
            category: 'strategic',
            value: evidence.filter(e =>
              (e.person === person.name || e.subject === person.name) &&
              e.category === 'strategic'
            ).length
          },
          {
            name: 'Delivery',
            category: 'delivery',
            value: evidence.filter(e =>
              (e.person === person.name || e.subject === person.name) &&
              e.category === 'delivery'
            ).length
          },
          {
            name: 'Leadership',
            category: 'leadership',
            value: evidence.filter(e =>
              (e.person === person.name || e.subject === person.name) &&
              e.category === 'leadership'
            ).length
          }
        ].filter(child => child.value > 0)
      })).filter(person => person.children.length > 0)
    };
  };

  const renderManualForm = (isEdit: boolean) => {
    const current = isEdit ? editingEvidence : newEvidence;
    if (!current) return null;

    const handleChange = (field: keyof Evidence, value: any) => {
      if (isEdit && editingEvidence) {
        setEditingEvidence({ ...editingEvidence, [field]: value });
      } else {
        setNewEvidence(prev => ({ ...prev, [field]: value }));
      }
    };

    const formBorderColor = getVibrantColor(categoryColors.technical, isVibrantMode);

    return (
      <div className={`mb-4 rounded-xl border overflow-hidden`} style={{ borderColor: formBorderColor }}>
        <div className={`px-4 py-2.5 flex items-center justify-between border-b`} style={{ background: `linear-gradient(to right, ${formBorderColor}25, ${formBorderColor}08)`, borderBottomColor: `${formBorderColor}40` }}>
          <h3 className={`text-sm font-bold ${isDark ? 'text-slate-100' : 'text-slate-800'}`}>
            {isEdit ? 'Edit Evidence' : 'Add New Evidence'}
          </h3>
          <button onClick={() => isEdit ? setEditingEvidence(null) : resetForm()} className={`p-1.5 rounded-lg ${isDark ? 'hover:bg-slate-700 text-slate-400' : 'hover:bg-slate-100 text-slate-500'}`}>✕</button>
        </div>
        <div className="p-4">

          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className={`block text-xs font-semibold mb-1 ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                  This evidence is about:
                </label>
                <select
                  value={current.direction || 'about-them'}
                  onChange={(e) => handleChange('direction', e.target.value)}
                  className={`w-full px-3 py-2 rounded-lg border text-sm ${isDark ? 'bg-slate-700 border-slate-600 text-slate-100' : 'bg-white border-slate-300 text-slate-900'
                    }`}
                >
                  <option value="about-them">👥 Them (their work/performance) → Shows as TEAM</option>
                  <option value="about-me">📝 Me (my work/trust they give me) → Shows as ME</option>
                </select>
                <p className={`text-xs mt-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                  {current.direction === 'about-me'
                    ? '💡 Use when: Someone praised you, gave you feedback, or showed trust in you'
                    : '💡 Use when: Recording their work, achievements, or what someone observed about them'
                  }
                </p>
              </div>

              <div>
                <label className={`block text-xs font-semibold mb-1 ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                  {current.direction === 'about-me' ? 'Who gave this feedback/trust?' : 'Who observed this? (Optional)'}
                </label>
                <input
                  type="text"
                  value={current.observer || ''}
                  onChange={(e) => handleChange('observer', e.target.value)}
                  className={`w-full px-3 py-2 rounded-lg border text-sm ${isDark ? 'bg-slate-700 border-slate-600 text-slate-100 placeholder-slate-400' : 'bg-white border-slate-300 text-slate-900 placeholder-slate-500'
                    }`}
                  placeholder={current.direction === 'about-me' ? 'e.g., Florbela Viegas' : 'Leave blank if you observed (defaults to you)'}
                />
                <p className={`text-xs mt-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                  {current.direction === 'about-me'
                    ? '⚠️ Required for "about-me" evidence - who noticed/praised your work?'
                    : '💡 Optional - defaults to you if blank. Use for third-party observations (e.g., "Francis thanked Brendan")'
                  }
                </p>
              </div>

              <div>
                <label className={`block text-xs font-semibold mb-1 ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>Person Type</label>
                <select
                  value={current.subjectType || 'list-person'}
                  onChange={(e) => {
                    handleChange('subjectType', e.target.value);
                    handleChange('subject', '');
                  }}
                  className={`w-full px-3 py-2 rounded-lg border text-sm ${isDark ? 'bg-slate-700 border-slate-600 text-slate-100' : 'bg-white border-slate-300 text-slate-900'
                    }`}
                >
                  <option value="list-person">👥 Team Member (from list)</option>
                  <option value="other-person">➕ Other Person (free text)</option>
                </select>
              </div>
            </div>

            <div>
              <label className={`block text-xs font-semibold mb-1 ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                {current.direction === 'about-me'
                  ? (current.subjectType === 'other-person' ? 'From (Free Text)' : 'From (Team Member)')
                  : (current.subjectType === 'other-person' ? 'Person Name (Free Text)' : 'Person')
                }
              </label>

              {current.subjectType === 'other-person' ? (
                <input
                  type="text"
                  value={current.subject || ''}
                  onChange={(e) => handleChange('subject', e.target.value)}
                  className={`w-full px-3 py-2 rounded-lg border text-sm ${isDark ? 'bg-slate-700 border-slate-600 text-slate-100 placeholder-slate-400' : 'bg-white border-slate-300 text-slate-900 placeholder-slate-500'
                    }`}
                  placeholder="Enter name..."
                />
              ) : (
                <select
                  value={current.subject || current.person || ''}
                  onChange={(e) => handleChange('subject', e.target.value)}
                  className={`w-full px-3 py-2 rounded-lg border text-sm ${isDark ? 'bg-slate-700 border-slate-600 text-slate-100' : 'bg-white border-slate-300 text-slate-900'
                    }`}
                >
                  <option value="">-- Select --</option>
                  {people.map(p => <option key={p.name} value={p.name}>{p.name}</option>)}
                </select>
              )}
            </div>

            <div>
              <label className={`block text-xs font-semibold mb-1 ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>Source</label>
              <select
                value={current.source || 'manual'}
                onChange={(e) => handleChange('source', e.target.value)}
                className={`w-full px-3 py-2 rounded-lg border text-sm ${isDark ? 'bg-slate-700 border-slate-600 text-slate-100' : 'bg-white border-slate-300 text-slate-900'
                  }`}
              >
                <option value="manual">📝 Manual</option>
                <option value="email">📧 Email</option>
                <option value="slack">💬 Slack</option>
                <option value="meeting">👥 Meeting</option>
                <option value="onenote">📄 OneNote</option>
                <option value="gitlab">🦊 GitLab</option>
              </select>
            </div>

            <div>
              <label className={`block text-xs font-semibold mb-1 ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>Title</label>
              <input
                type="text"
                value={current.title}
                onChange={(e) => handleChange('title', e.target.value)}
                className={`w-full px-3 py-2 rounded-lg border text-sm ${isDark ? 'bg-slate-700 border-slate-600 text-slate-100 placeholder-slate-400' : 'bg-white border-slate-300 text-slate-900 placeholder-slate-500'
                  }`}
                placeholder="Brief description"
              />
            </div>

            <div>
              <label className={`block text-xs font-semibold mb-1 ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>Description</label>
              <textarea
                value={current.description}
                onChange={(e) => handleChange('description', e.target.value)}
                className={`w-full px-3 py-2 rounded-lg border text-sm ${isDark ? 'bg-slate-700 border-slate-600 text-slate-100 placeholder-slate-400' : 'bg-white border-slate-300 text-slate-900 placeholder-slate-500'
                  }`}
                rows={3}
                placeholder="Detailed context and impact"
              />
            </div>

            <div className="grid grid-cols-4 gap-4">
              <div>
                <label className={`block text-xs font-semibold mb-1 ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>Category</label>
                <select
                  value={current.category}
                  onChange={(e) => handleChange('category', e.target.value)}
                  className={`w-full px-3 py-2 rounded-lg border text-sm ${isDark ? 'bg-slate-700 border-slate-600 text-slate-100' : 'bg-white border-slate-300 text-slate-900'
                    }`}
                >
                  <option value="technical">Technical</option>
                  <option value="coaching">Coaching</option>
                  <option value="strategic">Strategic</option>
                  <option value="delivery">Delivery</option>
                  <option value="leadership">Leadership</option>
                </select>
              </div>
              <div>
                <label className={`block text-xs font-semibold mb-1 ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>Priority</label>
                <select
                  value={current.priority}
                  onChange={(e) => handleChange('priority', e.target.value)}
                  className={`w-full px-3 py-2 rounded-lg border text-sm ${isDark ? 'bg-slate-700 border-slate-600 text-slate-100' : 'bg-white border-slate-300 text-slate-900'
                    }`}
                >
                  <option value="high">High</option>
                  <option value="medium">Medium</option>
                  <option value="low">Low</option>
                </select>
              </div>
              <div>
                <label className={`block text-xs font-semibold mb-1 ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>Date</label>
                <input
                  type="date"
                  value={current.date}
                  onChange={(e) => handleChange('date', e.target.value)}
                  className={`w-full px-3 py-2 rounded-lg border text-sm ${isDark ? 'bg-slate-700 border-slate-600 text-slate-100' : 'bg-white border-slate-300 text-slate-900'
                    }`}
                />
              </div>
              <div>
                <label className={`block text-xs font-semibold mb-1 ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>Impact</label>
                <input
                  type="text"
                  value={current.impact || ''}
                  onChange={(e) => handleChange('impact', e.target.value)}
                  className={`w-full px-3 py-2 rounded-lg border text-sm ${isDark ? 'bg-slate-700 border-slate-600 text-slate-100 placeholder-slate-400' : 'bg-white border-slate-300 text-slate-900 placeholder-slate-500'
                    }`}
                  placeholder="Why it matters"
                />
              </div>
            </div>

            {/* ✅ ATTRIBUTION PREVIEW - Shows how evidence will appear */}
            {current.title && current.subject && (
              <div className={`p-4 rounded-lg border-2 ${isDark ? 'bg-blue-900/20 border-blue-600/40' : 'bg-blue-50 border-blue-300'
                }`}>
                <div className={`text-xs font-semibold mb-2 ${isDark ? 'text-blue-300' : 'text-blue-700'}`}>
                  📋 Preview - How this will appear:
                </div>
                <div className="space-y-1 text-xs">
                  <div className={isDark ? 'text-slate-300' : 'text-slate-700'}>
                    <span className="font-semibold">Subject:</span> {
                      current.direction === 'about-me' ? 'Nitin Sharma' : current.subject
                    }
                  </div>
                  <div className={isDark ? 'text-slate-300' : 'text-slate-700'}>
                    <span className="font-semibold">Observer:</span> {
                      current.observer?.trim()
                        ? current.observer.trim()
                        : current.direction === 'about-me'
                          ? current.subject
                          : 'Nitin Sharma'
                    }
                  </div>
                  <div className={isDark ? 'text-slate-300' : 'text-slate-700'}>
                    <span className="font-semibold">Will show as:</span> {
                      current.direction === 'about-me'
                        ? <span className={`ml-1 px-2 py-0.5 rounded ${isDark ? 'bg-blue-900/40 text-blue-300' : 'bg-blue-100 text-blue-700'}`}>📝 ME</span>
                        : people.some(p => p.category === 'team' && p.name === current.subject)
                          ? <span className={`ml-1 px-2 py-0.5 rounded ${isDark ? 'bg-green-900/40 text-green-300' : 'bg-green-100 text-green-700'}`}>👥 TEAM</span>
                          : <span className={`ml-1 px-2 py-0.5 rounded ${isDark ? 'bg-purple-900/40 text-purple-300' : 'bg-purple-100 text-purple-700'}`}>🤝 OTHER</span>
                    }
                  </div>
                  {current.observer?.trim() && (
                    <div className={`mt-2 p-2 rounded ${isDark ? 'bg-green-900/20 text-green-300' : 'bg-green-50 text-green-700'}`}>
                      ✅ Custom observer will be used: {current.observer}
                    </div>
                  )}
                </div>
              </div>
            )}

            <Button
              variant="primary"
              onClick={isEdit ? updateEvidence : addEvidence}
              fullWidth
              className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700"
            >
              {isEdit ? '💾 Save Changes' : '✅ Add Evidence'}
            </Button>
          </div>
        </div>
      </div>
    );
  };

  // Get category colors with vibrant support
  const getCategoryStyle = (category: string) => {
    const baseColors: Record<string, string> = {
      technical: categoryColors.technical,
      coaching: statusColors.success,
      strategic: categoryColors.strategic,
      delivery: statusColors.error,
      leadership: categoryColors.leadership
    };

    const color = getVibrantColor(baseColors[category] || categoryColors.technical, isVibrantMode);
    const opacity = getVibrantOpacity(isVibrantMode, isDark ? 0.15 : 0.1);

    return {
      borderColor: color,
      backgroundColor: `${color}${Math.round(opacity * 255).toString(16).padStart(2, '0')}`,
      boxShadow: isVibrantMode ? `0 0 12px ${color}30` : undefined
    };
  };

  const headerColor = getVibrantColor(categoryColors.leadership, isVibrantMode);
  const surfaceCls = isDark ? 'bg-slate-800/50 border-slate-700/50' : 'bg-white/80 border-slate-200';

  return (
    <div className="flex flex-col gap-3 min-h-full">
      {/* Compact Header */}
      <div className={`rounded-xl border overflow-hidden ${surfaceCls}`}>
        <div className={`px-4 py-3 flex items-center justify-between border-b bg-gradient-to-r ${isDark ? 'from-purple-600/30 to-blue-600/15 border-purple-500/40' : 'from-purple-100 to-blue-50 border-purple-300'}`}>
          <div className="flex items-center gap-2.5">
            <Brain className="w-4 h-4 flex-shrink-0" style={{ color: headerColor }} />
            <div>
              <h2 className={`text-sm font-bold ${isDark ? 'text-slate-100' : 'text-slate-800'}`}>Evidence & Intelligence Hub</h2>
              <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Collect, extract & manage performance evidence</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={loadEvidence} disabled={isLoading} className={`p-1.5 rounded-lg transition-all ${isDark ? 'hover:bg-slate-700' : 'hover:bg-white/60'}`} title="Refresh">
              <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} style={{ color: headerColor }} />
            </button>
            <button onClick={() => { setActiveTab('manual'); setShowAddForm(true); }} className="px-3 py-1.5 rounded-lg bg-green-600 hover:bg-green-700 text-white text-xs font-semibold flex items-center gap-1.5">
              <Plus className="w-3.5 h-3.5" /> Add Evidence
            </button>
          </div>
        </div>
        {/* Inline stats bar */}
        <div className={`flex divide-x ${isDark ? 'divide-slate-700/50' : 'divide-slate-200'}`}>
          {[
            { value: stats.total, label: 'Total', color: headerColor },
            { value: stats.manual, label: 'Manual', color: getVibrantColor(categoryColors.technical, isVibrantMode) },
            { value: stats.aiExtracted, label: 'AI', color: getVibrantColor(statusColors.success, isVibrantMode) },
            { value: stats.technical, label: 'Technical', color: getVibrantColor(categoryColors.technical, isVibrantMode) },
            { value: stats.coaching, label: 'Coaching', color: getVibrantColor(statusColors.success, isVibrantMode) },
            { value: stats.strategic, label: 'Strategic', color: getVibrantColor(categoryColors.strategic, isVibrantMode) },
            { value: stats.delivery, label: 'Delivery', color: getVibrantColor(statusColors.error, isVibrantMode) }
          ].map((stat, idx) => (
            <div key={idx} className="flex-1 py-2 text-center">
              <p className="text-base font-bold leading-tight" style={{ color: stat.color }}>{stat.value}</p>
              <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{stat.label}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Tabs + Content */}
      <div className={`rounded-xl border flex-1 flex flex-col overflow-hidden ${surfaceCls}`}>
        <div className={`flex gap-1 p-1 border-b flex-shrink-0 ${isDark ? 'border-slate-700/50' : 'border-slate-200'}`}>
          {[
            { id: 'all', label: 'All', count: stats.total },
            { id: 'manual', label: 'Manual', count: stats.manual },
            { id: 'ai', label: 'AI Extract', count: stats.aiExtracted },
            { id: 'stats', label: 'Distribution' },
            { id: 'flow', label: 'Evidence Flow' },
            { id: 'timeline', label: 'Timeline View' },
            { id: 'tree', label: 'Tree Map' }
          ].map(tab => (
            <button key={tab.id} onClick={() => setActiveTab(tab.id as any)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap ${activeTab === tab.id ? 'bg-gradient-to-r from-purple-600 to-blue-600 text-white shadow' : isDark ? 'hover:bg-slate-700 text-slate-400' : 'hover:bg-slate-100 text-slate-500'}`}>
              {tab.label}{'count' in tab ? ` (${tab.count})` : ''}
            </button>
          ))}
        </div>
        <div className="flex-1 overflow-y-auto p-4">

        {isLoading ? (
          <div className="text-center py-12">
            <RefreshCw className={`w-12 h-12 mx-auto mb-4 animate-spin`} style={{ color: headerColor }} />
            <p className={isDark ? 'text-slate-400' : 'text-slate-600'}>Loading evidence...</p>
          </div>
        ) : (
          <>
            {/* MANUAL TAB */}
            {activeTab === 'manual' && (
              <div>
                {showAddForm && renderManualForm(false)}
                {editingEvidence && renderManualForm(true)}

                {!showAddForm && !editingEvidence && (
                  <div className={`text-center py-12 ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                    <FileText className={`w-16 h-16 mx-auto mb-4 ${isDark ? 'text-slate-500' : 'text-slate-400'}`} />
                    <p className="mb-4 font-medium">Click "Add Evidence" to create a new evidence item</p>
                  </div>
                )}
              </div>
            )}

            {/* AI TAB */}
            {activeTab === 'ai' && (
              <div>
                <div className="grid grid-cols-2 gap-6 mb-6">
                  <div>
                    <label className={`block text-xs font-semibold mb-1 ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                      Who is this about?
                    </label>
                    <select
                      value={selectedContext}
                      onChange={(e) => setSelectedContext(e.target.value)}
                      className={`w-full px-3 py-2 rounded-lg border text-sm ${isDark ? 'bg-slate-700 border-slate-600 text-slate-100' : 'bg-white border-slate-300 text-slate-900'
                        }`}
                    >
                      <option value="">-- Select person --</option>
                      {people.map(p => <option key={p.name} value={p.name}>{p.name}</option>)}
                    </select>
                  </div>
                  <div className="flex items-end">
                    <Button
                      variant="primary"
                      onClick={processWithAI}
                      disabled={!inputText.trim() || !selectedContext || isProcessing}
                      fullWidth
                      className="bg-gradient-to-r from-green-600 to-blue-600"
                      icon={isProcessing ? (
                        <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                      ) : (
                        <Sparkles className="w-5 h-5" />
                      )}
                    >
                      {isProcessing ? 'Processing...' : 'Extract Evidence'}
                    </Button>
                  </div>
                </div>

                <textarea
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  className={`w-full h-64 p-4 rounded-lg border-2 font-mono text-sm ${isDark ? 'bg-slate-700 border-slate-600 text-slate-100' : 'bg-white border-slate-300 text-slate-900'
                    }`}
                  placeholder="Paste meeting notes..."
                />

                {extractedItems.length > 0 && (
                  <div className="mt-6">
                    <div className="flex justify-between items-center mb-4">
                      <h3 className={`text-xl font-bold ${isDark ? 'text-slate-100' : 'text-slate-800'}`}>
                        ✨ Extracted ({extractedItems.length})
                      </h3>
                      <Button variant="primary" onClick={saveAllExtracted} className="bg-green-600">
                        ✅ Save All
                      </Button>
                    </div>

                    <div className="space-y-3">
                      {extractedItems.map(item => {
                        const style = getCategoryStyle(item.category);

                        return (
                          <div
                            key={item.id}
                            className="p-4 rounded-lg border-2"
                            style={style}
                          >
                            <div className="flex justify-between">
                              <div className="flex-1">
                                <h4 className={`font-bold ${isDark ? 'text-slate-100' : 'text-slate-800'}`}>
                                  {item.title}
                                </h4>
                                <p className={`text-sm mt-1 ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                                  {item.description}
                                </p>
                              </div>
                              <div className="flex gap-2 ml-4">
                                <Button variant="primary" size="sm" onClick={() => saveExtractedItem(item)} className="bg-green-600">
                                  Save
                                </Button>
                                <Button variant="secondary" size="sm" onClick={() => discardExtractedItem(item.id)}>
                                  Discard
                                </Button>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* STATS TAB */}
            {activeTab === 'stats' && (
              <div>
                <div className="flex items-center justify-between mb-4">
                  <h3 className={`text-xl font-bold ${isDark ? 'text-slate-100' : 'text-slate-800'}`}>
                    📊 Evidence Distribution
                  </h3>
                  <div className="flex gap-2">
                    <Button
                      variant={!showTreeMap ? 'primary' : 'secondary'}
                      size="sm"
                      onClick={() => setShowTreeMap(false)}
                    >
                      📊 Bar Chart
                    </Button>
                    <Button
                      variant={showTreeMap ? 'primary' : 'secondary'}
                      size="sm"
                      onClick={() => setShowTreeMap(true)}
                    >
                      🗂️ Tree Map
                    </Button>
                  </div>
                </div>

                {!showTreeMap ? (
                  <BarChart
                    data={categoryBarData}
                    height={300}
                    horizontal={true}
                    onClick={(category) => {
                      setFilterCategory(category.toLowerCase());
                      setActiveTab('all');
                    }}
                  />
                ) : (
                  <TreeMap
                    data={getTreeMapData()}
                    width={900}
                    height={500}
                    onNodeClick={(node) => console.log('Clicked:', node.name)}
                  />
                )}
              </div>
            )}

            {/* FLOW TAB */}
            {activeTab === 'flow' && (
              <div>
                <h3 className={`text-xl font-bold mb-4 ${isDark ? 'text-slate-100' : 'text-slate-800'}`}>
                  🌊 Evidence Flow Visualization
                </h3>
                <p className={`text-sm mb-4 ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                  Shows how evidence flows: People → Categories → Priorities
                </p>
                <SankeyDiagram
                  data={sankeyData}
                  width={900}
                  height={500}
                />
              </div>
            )}

            {/* TIMELINE TAB */}
            {activeTab === 'timeline' && (
              <div>
                <h3 className={`text-xl font-bold mb-4 ${isDark ? 'text-slate-100' : 'text-slate-800'}`}>
                  📅 Evidence Timeline
                </h3>
                <InteractiveTimeline
                  events={timelineEvents}
                  width={900}
                  height={400}
                  onEventClick={(event) => console.log('Event clicked:', event.title)}
                />
              </div>
            )}

            {/* TREE TAB */}
            {activeTab === 'tree' && (
              <div>
                <h3 className={`text-xl font-bold mb-4 ${isDark ? 'text-slate-100' : 'text-slate-800'}`}>
                  🗂️ Hierarchical Distribution
                </h3>
                <TreeMap
                  data={getTreeMapData()}
                  width={900}
                  height={500}
                  onNodeClick={(node) => console.log('Node clicked:', node.name)}
                />
              </div>
            )}

            {/* ALL EVIDENCE TAB */}
            {activeTab === 'all' && (
              <div>
                <div className="grid grid-cols-4 gap-4 mb-6">
                  <div>
                    <select
                      value={filterCategory}
                      onChange={(e) => setFilterCategory(e.target.value)}
                      className={`w-full px-2.5 py-1.5 rounded-lg border text-xs ${isDark ? 'bg-slate-700 border-slate-600 text-slate-100' : 'bg-white border-slate-300 text-slate-900'
                        }`}
                    >
                      <option value="">All Categories</option>
                      <option value="technical">Technical</option>
                      <option value="coaching">Coaching</option>
                      <option value="strategic">Strategic</option>
                      <option value="delivery">Delivery</option>
                      <option value="leadership">Leadership</option>
                    </select>
                  </div>
                  <div>
                    <select
                      value={filterPerson}
                      onChange={(e) => setFilterPerson(e.target.value)}
                      className={`w-full px-2.5 py-1.5 rounded-lg border text-xs ${isDark ? 'bg-slate-700 border-slate-600 text-slate-100' : 'bg-white border-slate-300 text-slate-900'
                        }`}
                    >
                      <option value="">All People</option>
                      {people.map(p => <option key={p.name} value={p.name}>{p.name}</option>)}
                    </select>
                  </div>
                  <div>
                    <select
                      value={filterDirection}
                      onChange={(e) => setFilterDirection(e.target.value)}
                      className={`w-full px-2.5 py-1.5 rounded-lg border text-xs ${isDark ? 'bg-slate-700 border-slate-600 text-slate-100' : 'bg-white border-slate-300 text-slate-900'
                        }`}
                    >
                      <option value="">All Evidence</option>
                      <option value="about-me">📝 About Me ({evidence.filter(e => e.direction === 'about-me' || e.subject === 'Nitin Dutt Sharma').length})</option>
                      <option value="about-team">👥 About Team ({evidence.filter(e => {
                        const teamMembers = people.filter(p => p.category === 'team').map(p => p.name);
                        return e.direction === 'about-them' && teamMembers.includes(e.subject || e.person || '');
                      }).length})</option>
                      <option value="about-others">🤝 About Others</option>
                    </select>
                  </div>
                  <div>
                    <select
                      value={filterPriority}
                      onChange={(e) => setFilterPriority(e.target.value)}
                      className={`w-full px-2.5 py-1.5 rounded-lg border text-xs ${isDark ? 'bg-slate-700 border-slate-600 text-slate-100' : 'bg-white border-slate-300 text-slate-900'
                        }`}
                    >
                      <option value="">All Priorities</option>
                      <option value="high">High</option>
                      <option value="medium">Medium</option>
                      <option value="low">Low</option>
                    </select>
                  </div>
                  <div>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => { setFilterCategory(''); setFilterPerson(''); setFilterPriority(''); setFilterDirection(''); }}
                      fullWidth
                    >
                      Clear
                    </Button>
                  </div>
                </div>

                <div className="space-y-2">
                  {filteredEvidence.length === 0 && (
                    <div className={`text-center py-12 ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                      <FileText className={`w-16 h-16 mx-auto mb-4 ${isDark ? 'text-slate-500' : 'text-slate-400'}`} />
                      <p>No evidence items found</p>
                      {evidence.length > 0 && <p className="text-sm mt-2">Try adjusting your filters</p>}
                    </div>
                  )}

                  {paginatedEvidence.map(item => {
                    const style = getCategoryStyle(item.category);

                    return (
                      <div
                        key={item.id}
                        className="px-3 py-2.5 rounded-lg border-l-4 transition-all duration-200"
                        style={style}
                      >
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-2 flex-wrap">
                              <span className={`text-xs font-bold uppercase px-2.5 py-1 rounded ${isDark ? 'bg-slate-700 text-slate-200' : 'bg-white text-slate-900'
                                }`}>
                                {item.category}
                              </span>
                              {/* NEW: Direction badge */}
                              <span className={`text-xs font-semibold px-2.5 py-1 rounded ${item.direction === 'about-me' ||
                                  item.subject === 'Nitin Sharma' ||
                                  item.subject === 'Nitin Dutt Sharma' ||
                                  item.observer === 'Nitin Sharma' ||
                                  item.observer === 'Nitin Dutt Sharma'
                                  ? isDark ? 'bg-blue-900/40 text-blue-300 border border-blue-600/50' : 'bg-blue-100 text-blue-700 border border-blue-300'
                                  : people.filter(p => p.category === 'team').map(p => p.name).includes(item.subject || item.person || '')
                                    ? isDark ? 'bg-green-900/40 text-green-300 border border-green-600/50' : 'bg-green-100 text-green-700 border border-green-300'
                                    : isDark ? 'bg-purple-900/40 text-purple-300 border border-purple-600/50' : 'bg-purple-100 text-purple-700 border border-purple-300'
                                }`}>
                                {item.direction === 'about-me' ||
                                  item.subject === 'Nitin Sharma' ||
                                  item.subject === 'Nitin Dutt Sharma' ||
                                  item.observer === 'Nitin Sharma' ||
                                  item.observer === 'Nitin Dutt Sharma' ? '📝 ME' :
                                  people.filter(p => p.category === 'team').map(p => p.name).includes(item.subject || item.person || '') ? '👥 TEAM' : '🤝 OTHER'}
                              </span>
                              <StatusDot status={getPriorityStatus(item.priority)} size="sm" withLabel />
                              <span className={`text-xs ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                                {new Date(item.date).toLocaleDateString()}
                              </span>
                              {(item.subject || item.person) && (
                                <span className={`text-xs font-semibold ${isDark ? 'text-blue-400' : 'text-blue-600'}`}>
                                  @ {item.subject || item.person}
                                </span>
                              )}
                              {item.source && (
                                <span className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                                  • {item.source}
                                </span>
                              )}
                            </div>

                            <h3 className={`font-bold mb-1 ${isDark ? 'text-slate-100' : 'text-slate-800'}`}>
                              {item.title}
                            </h3>
                            <p className={`text-sm ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                              {item.description}
                            </p>
                          </div>

                          <div className="flex gap-2 ml-4">
                            <button
                              onClick={() => startEdit(item)}
                              className={`p-2 rounded-lg transition-smooth ${isDark ? 'text-blue-400 hover:bg-slate-700' : 'text-blue-600 hover:bg-blue-50'
                                }`}
                            >
                              <Edit className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => initiateDelete(item.id)}
                              className={`p-2 rounded-lg transition-smooth ${isDark ? 'text-red-400 hover:bg-slate-700' : 'text-red-600 hover:bg-red-50'
                                }`}
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}

                  {hasMore && (
                    <button onClick={() => setPage(p => p + 1)}
                      className={`w-full py-3 text-sm font-medium rounded-xl ${isDark ? 'bg-[#1a1f2e] text-slate-400 hover:text-slate-200' : 'bg-[#f1f4f9] text-slate-500 hover:text-slate-700'}`}>
                      Load {Math.min(PAGE_SIZE, filteredEvidence.length - page * PAGE_SIZE)} more ({filteredEvidence.length - page * PAGE_SIZE} remaining)
                    </button>
                  )}
                </div>
              </div>
            )}

          </>
        )}
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      {deleteConfirmId && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50">
          <div className={`rounded-xl shadow-2xl p-6 max-w-sm w-full mx-4 border ${isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'}`}>
            <h3 className={`text-sm font-semibold mb-1 ${isDark ? 'text-slate-100' : 'text-slate-900'}`}>Delete Evidence?</h3>
            <p className={`text-xs mb-4 ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>This cannot be undone.</p>
            <div className="flex gap-2 justify-end">
              <button onClick={() => setDeleteConfirmId(null)} className={`px-3 py-1.5 rounded-lg text-xs font-medium ${isDark ? 'bg-slate-700 hover:bg-slate-600 text-slate-300' : 'bg-slate-100 hover:bg-slate-200 text-slate-600'}`}>Cancel</button>
              <button onClick={confirmDelete} className="px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-semibold">Delete</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default EvidenceIntelligenceHub;