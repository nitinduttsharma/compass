// src/components/OneNote.tsx - v2.0.9
// INTEGRATED with AI Prompt Library - NO hardcoded prompts
// ✅ FIX: Robust JSON parsing for production builds

import React, { useState } from 'react';
import { Person, OneNoteDocument, MeetingType, Evidence } from '../types';
import { FileText, Sparkles, Copy, Check, Brain, ArrowRight, RefreshCw, Eye, Lightbulb, Calendar, CheckCircle2, AlertTriangle, Handshake } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../hooks/useToast';
import { dataManager } from '../services/dataManager';
import { promptLibraryService } from '../services/promptLibraryService';
import { oneNoteDocumentService } from '../services/oneNoteDocumentService';
import { categoryColors } from '../constants/colors';
import { getVibrantColor, getVibrantGlow, getVibrantOpacity } from '../utils/d3-helpers';

interface OneNoteProps {
  people: Person[];
  onUpdate?: () => void;
}

type TemplateType = 'director' | 'peer' | 'team';
type WorkflowStep = 'input' | 'prompt-generated' | 'output-pasted' | 'extracted';

interface CoachingMirrorPrompt {
  personName: string;
  topic: string;
  priority: Evidence['priority'];
}

const OneNote = ({ people, onUpdate }: OneNoteProps) => {
  const { isDark, isVibrantMode } = useTheme();
  const { toast } = useToast();
  const [selectedPersonId, setSelectedPersonId] = useState('');
  const [rawNotes, setRawNotes] = useState('');
  const [generatedPrompt, setGeneratedPrompt] = useState('');
  const [claudeOutput, setClaudeOutput] = useState('');
  const [extractedEvidence, setExtractedEvidence] = useState<any[]>([]);
  const [workflowStep, setWorkflowStep] = useState<WorkflowStep>('input');
  const [isGenerating, setIsGenerating] = useState(false);
  const [isExtracting, setIsExtracting] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [promptCopied, setPromptCopied] = useState(false);
  const [showDuplicateModal, setShowDuplicateModal] = useState(false);
  const [duplicateInfo, setDuplicateInfo] = useState<{ alreadySaved: any[], newItems: any[] }>({ alreadySaved: [], newItems: [] });
  const [savedDocument, setSavedDocument] = useState<OneNoteDocument | undefined>();
  const [showViewButton, setShowViewButton] = useState(false);
  const [coachingMirrorPrompt, setCoachingMirrorPrompt] = useState<CoachingMirrorPrompt | null>(null);
  const [coachingMirrorShownThisSession, setCoachingMirrorShownThisSession] = useState(false);

  const selectedPerson = people.find(p => p.id === selectedPersonId);

  // Check localStorage for prefill request (survives navigation)
  React.useEffect(() => {
    const checkPrefill = () => {
      const prefillPerson = localStorage.getItem('compass-onenote-prefill-person');

      if (prefillPerson) {
        console.log('💾 OneNote found prefill request from localStorage:', prefillPerson);

        // Clear the request
        localStorage.removeItem('compass-onenote-prefill-person');

        // Find person by name
        const foundPerson = people.find(p => p.name === prefillPerson);

        if (foundPerson) {
          console.log('✅ OneNote: Auto-selecting person:', foundPerson.name, 'ID:', foundPerson.id);
          setSelectedPersonId(foundPerson.id);
        } else {
          console.warn('❌ OneNote: Person not found:', prefillPerson);
          console.log('Available people:', people.map(p => p.name));
        }
      }
    };

    // Check immediately on mount
    checkPrefill();

    // Also check after short delay (in case people array loads late)
    const timer = setTimeout(checkPrefill, 200);
    return () => clearTimeout(timer);
  }, [people]);

  const detectTemplateType = (person: Person): TemplateType => {
    if (person.category === 'leadership') return 'director';
    if (person.category === 'peers') return 'peer';
    return 'team';
  };

  const extractMeetingDate = (notes: string): string => {
    const dateMatch = notes.match(/\b(\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4}|\w+ \d{1,2},? \d{4})\b/);
    if (dateMatch) {
      try {
        const parsed = new Date(dateMatch[0]);
        if (!isNaN(parsed.getTime())) {
          return parsed.toISOString().split('T')[0];
        }
      } catch (e) { }
    }
    return new Date().toISOString().split('T')[0];
  };

  // ✅ INTEGRATED: Get prompt from AI Library, substitute variables
  const generatePromptForClaude = async () => {
    if (!rawNotes.trim()) {
      toast.warning('Please paste your raw meeting notes first');
      return;
    }
    if (!selectedPersonId || !selectedPerson) {
      toast.warning('Please select who this is about');
      return;
    }

    setIsGenerating(true);

    try {
      // Determine which prompt to use based on person type
      const templateType = detectTemplateType(selectedPerson);
      let promptId = 'onenote-direct-report-v2';

      if (templateType === 'director') {
        promptId = 'onenote-manager-v2';
      } else if (templateType === 'peer') {
        promptId = 'onenote-peer-v2';
      }

      // ✅ GET PROMPT FROM AI LIBRARY (not hardcoded)
      const prompt = await promptLibraryService.getById(promptId);

      if (!prompt) {
        toast.warning(`Prompt not found: ${promptId}. Please check AI Prompt Library.`);
        setIsGenerating(false);
        return;
      }

      // Get meeting history for number
      const history = await oneNoteDocumentService.getHistory(selectedPerson.name);
      const meetingDate = extractMeetingDate(rawNotes);

      // ✅ SUBSTITUTE VARIABLES (not hardcoded)
      const variables: Record<string, string> = {
        PERSON_NAME: selectedPerson.name,
        PERSON_ROLE: selectedPerson.role,
        PEER_NAME: selectedPerson.name,
        PEER_ROLE: selectedPerson.role,
        MANAGER_NAME: selectedPerson.name,
        MEETING_DATE: meetingDate,
        MEETING_NUMBER: String(history.length + 1),
        RAW_NOTES: rawNotes
      };

      // Simple variable substitution
      let finalPrompt = prompt.promptText;
      Object.entries(variables).forEach(([key, value]) => {
        const regex = new RegExp(`{{${key}}}`, 'g');
        finalPrompt = finalPrompt.replace(regex, value);
      });

      setGeneratedPrompt(finalPrompt);
      setWorkflowStep('prompt-generated');

      console.log('✅ Generated prompt from AI Library:', promptId);

    } catch (error) {
      console.error('❌ Prompt generation failed:', error);
      toast.error('Failed to generate prompt. Check console for details.');
    } finally {
      setIsGenerating(false);
    }
  };

  // ✅ v2.0.9 FIX: Robust JSON extraction with multiple patterns
  const extractJsonFromOutput = (output: string): { markdown: string; json: any | null } => {
    let structuredData = null;
    let markdownContent = output;

    // Pattern 1: ```json ... ``` (fenced code block)
    const fencedMatch = output.match(/```json\s*([\s\S]*?)```/);
    if (fencedMatch) {
      try {
        structuredData = JSON.parse(fencedMatch[1].trim());
        markdownContent = output.replace(/```json[\s\S]*?```/, '').trim();
        console.log('✅ Parsed JSON from fenced code block');
        return { markdown: markdownContent, json: structuredData };
      } catch (e) {
        console.warn('Failed to parse fenced JSON:', e);
      }
    }

    // Pattern 2: Look for ## STRUCTURED JSON: header
    const jsonHeaderMatch = output.match(/##\s*STRUCTURED JSON:?\s*([\s\S]*)/i);
    if (jsonHeaderMatch) {
      const afterHeader = jsonHeaderMatch[1].trim();
      // Remove any ``` fences if present
      const cleanJson = afterHeader.replace(/^```json?\s*/, '').replace(/```\s*$/, '');
      const jsonMatch = cleanJson.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        try {
          structuredData = JSON.parse(jsonMatch[0]);
          markdownContent = output.substring(0, output.search(/##\s*STRUCTURED JSON/i)).trim();
          console.log('✅ Parsed JSON after STRUCTURED JSON header');
          return { markdown: markdownContent, json: structuredData };
        } catch (e) {
          console.warn('Failed to parse JSON after header:', e);
        }
      }
    }

    // Pattern 3: Raw JSON object starting with {"metadata" or {"theirPerformance" or {"collaboration" or {"myLeadership"
    const jsonPatterns = [
      /\{\s*"metadata"\s*:/,
      /\{\s*"theirPerformance"\s*:/,
      /\{\s*"collaboration"\s*:/,
      /\{\s*"myLeadership"\s*:/
    ];

    for (const pattern of jsonPatterns) {
      const match = output.match(pattern);
      if (match && match.index !== undefined) {
        const jsonCandidate = output.substring(match.index);
        // Find the matching closing brace
        let braceCount = 0;
        let jsonEndIndex = -1;
        for (let i = 0; i < jsonCandidate.length; i++) {
          if (jsonCandidate[i] === '{') braceCount++;
          if (jsonCandidate[i] === '}') braceCount--;
          if (braceCount === 0) {
            jsonEndIndex = i + 1;
            break;
          }
        }

        if (jsonEndIndex > 0) {
          try {
            const jsonText = jsonCandidate.substring(0, jsonEndIndex);
            structuredData = JSON.parse(jsonText);
            markdownContent = output.substring(0, match.index).trim();
            console.log('✅ Parsed raw JSON object');
            return { markdown: markdownContent, json: structuredData };
          } catch (e) {
            console.warn('Failed to parse raw JSON:', e);
          }
        }
      }
    }

    // Pattern 4: Any JSON object with common keys
    const genericJsonMatch = output.match(/\{[\s\S]*?"evidence"[\s\S]*?\}/);
    if (genericJsonMatch) {
      try {
        // Find the full JSON by matching braces
        const startIdx = output.indexOf(genericJsonMatch[0].substring(0, 20));
        if (startIdx !== -1) {
          const jsonCandidate = output.substring(startIdx);
          let braceCount = 0;
          let jsonEndIndex = -1;
          for (let i = 0; i < jsonCandidate.length; i++) {
            if (jsonCandidate[i] === '{') braceCount++;
            if (jsonCandidate[i] === '}') braceCount--;
            if (braceCount === 0) {
              jsonEndIndex = i + 1;
              break;
            }
          }

          if (jsonEndIndex > 0) {
            const jsonText = jsonCandidate.substring(0, jsonEndIndex);
            structuredData = JSON.parse(jsonText);
            markdownContent = output.substring(0, startIdx).trim();
            console.log('✅ Parsed generic JSON with evidence key');
            return { markdown: markdownContent, json: structuredData };
          }
        }
      } catch (e) {
        console.warn('Failed to parse generic JSON:', e);
      }
    }

    console.warn('⚠️ No structured JSON found in output');
    return { markdown: markdownContent, json: null };
  };

  // ✅ PROCESS AND SAVE: Extract evidence from Claude output with JSON
  const processOneNoteOutput = async (output: string) => {
    if (!selectedPerson) return;

    try {
      // ✅ v2.0.9: Use robust JSON extraction
      const { markdown: markdownContent, json: structuredData } = extractJsonFromOutput(output);

      // Save OneNote document to persistence
      const meetingDate = extractMeetingDate(rawNotes);
      const history = await oneNoteDocumentService.getHistory(selectedPerson.name);

      const savedDoc = await oneNoteDocumentService.save({
        person: selectedPerson.name,
        meetingDate: meetingDate,
        meetingNumber: history.length + 1,
        meetingType: (detectTemplateType(selectedPerson) === 'director' ? 'manager' :
          detectTemplateType(selectedPerson) === 'team' ? 'direct-report' :
            'peer') as MeetingType,
        markdownContent: markdownContent.trim(),
        generatedAt: new Date(),
        promptUsed: detectTemplateType(selectedPerson) === 'director' ? 'onenote-manager-v2' :
          detectTemplateType(selectedPerson) === 'team' ? 'onenote-direct-report-v2' :
            'onenote-peer-v2',
        aiModel: 'Claude',
        evidenceCreated: structuredData?.theirPerformance?.evidence?.length ||
          structuredData?.myLeadership?.evidence?.length ||
          structuredData?.collaboration?.evidence?.length || 0,
        scoresUpdated: structuredData?.theirPerformance ? Object.keys(structuredData.theirPerformance.scores || {}) : [],
        actionsCreated: structuredData?.actions?.length || 0
      });

      setSavedDocument(savedDoc);
      setShowViewButton(true);

      console.log('✅ OneNote document saved to persistence:', savedDoc.id);

      // Process structured data if available
      if (structuredData) {
        await processStructuredData(structuredData, selectedPerson.name);
      } else {
        toast.warning('OneNote saved. No structured JSON detected — evidence not auto-extracted.');
        setWorkflowStep('input');
      }

    } catch (error) {
      console.error('Error saving OneNote document:', error);
      toast.error(`Error processing output: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  };

  // ✅ PROCESS STRUCTURED DATA: Extract evidence with trust signals
  const processStructuredData = async (data: any, personName: string) => {
    try {
      const allEvidence: any[] = [];

      // Process their performance evidence
      if (data.theirPerformance?.evidence) {
        for (const e of data.theirPerformance.evidence) {
          allEvidence.push({
            title: e.title || e.description.substring(0, 50),
            description: e.description,
            category: e.category,
            priority: e.priority,
            direction: 'about-them',
            subject: personName,
            observer: 'Nitin Sharma',
            person: personName,
            date: e.date || new Date().toISOString().split('T')[0],
            impact: e.impact || '',
            source: 'onenote-generator',
            tags: e.trustSignal ? ['trust-signal'] : [],
            verified: true,
            promotionRelevance: e.priority === 'high' ? 9 : e.priority === 'medium' ? 6 : 3
          });
        }
      }

      // Process my leadership evidence
      if (data.myLeadership?.evidence) {
        for (const e of data.myLeadership.evidence) {
          allEvidence.push({
            title: e.title || e.description.substring(0, 50),
            description: e.description,
            category: e.category,
            priority: e.priority,
            direction: 'about-me',
            subject: 'Nitin Sharma',
            observer: personName,
            person: personName,
            date: e.date || new Date().toISOString().split('T')[0],
            impact: e.impact || '',
            source: 'onenote-generator',
            tags: [],
            verified: true,
            promotionRelevance: e.promotionRelevance || 8
          });
        }
      }

      // Process collaboration evidence
      if (data.collaboration?.evidence) {
        for (const e of data.collaboration.evidence) {
          allEvidence.push({
            title: e.title || e.description.substring(0, 50),
            description: e.description,
            category: e.category,
            priority: e.priority,
            direction: 'about-me',
            subject: 'Nitin Sharma',
            observer: personName,
            person: personName,
            date: e.date || new Date().toISOString().split('T')[0],
            impact: e.impact || '',
            source: 'onenote-generator',
            tags: e.trustSignal ? ['trust-signal'] : [],
            verified: true,
            promotionRelevance: e.priority === 'high' ? 8 : 6
          });
        }
      }

      // Now use existing extraction modal to show and save
      const compassData = await dataManager.getAllEvidence();
      const newItems: any[] = [];
      const alreadySaved: any[] = [];

      allEvidence.forEach((item: any) => {
        // ✅ ENHANCED DEDUPLICATION: Check for similar evidence within 7 days
        const itemDate = new Date(item.date);
        const sevenDaysAgo = new Date(itemDate);
        sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
        const sevenDaysLater = new Date(itemDate);
        sevenDaysLater.setDate(sevenDaysLater.getDate() + 7);

        const exists = compassData.find((e: any) => {
          const existingDate = new Date(e.date);
          const titleMatch = e.title.toLowerCase().slice(0, 30) === item.title.toLowerCase().slice(0, 30);
          const subjectMatch = e.subject === item.subject;
          const categoryMatch = e.category === item.category;
          const dateInRange = existingDate >= sevenDaysAgo && existingDate <= sevenDaysLater;

          return titleMatch && subjectMatch && categoryMatch && dateInRange;
        });

        if (exists) {
          console.log(`⏭️ Skipping duplicate: "${item.title}" (found within 7 days)`);
          alreadySaved.push(item);
        } else {
          newItems.push(item);
        }
      });

      setDuplicateInfo({ alreadySaved, newItems });
      setExtractedEvidence(newItems);

      if (newItems.length > 0) {
        setShowDuplicateModal(true);
        setWorkflowStep('extracted');
      } else {
        toast.info('All evidence items already saved — no new items to add.');
      }

    } catch (error) {
      console.error('❌ Structured data processing failed:', error);
      toast.error(`Error processing evidence: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  };

  const extractEvidenceFromOutput = async () => {
    if (!claudeOutput.trim()) {
      toast.warning("Please paste Claude's output first");
      return;
    }

    setIsExtracting(true);

    try {
      // Save to persistence first
      await processOneNoteOutput(claudeOutput);

    } catch (error) {
      console.error('❌ Extraction failed:', error);
      toast.error(`Extraction failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    } finally {
      setIsExtracting(false);
    }
  };

  const saveExtractedEvidence = async () => {
    if (extractedEvidence.length === 0) return;

    setIsSaving(true);

    try {
      const total = extractedEvidence.length;
      let saved = 0;
      const errors: string[] = [];

      console.log(`💾 Starting save of ${total} evidence items...`);

      for (const item of extractedEvidence) {
        try {
          await dataManager.addEvidenceAsync(item);
          saved++;
          console.log(`✅ Saved ${saved}/${total}: ${item.title}`);
        } catch (error) {
          console.error(`❌ Failed to save: ${item.title}`, error);
          errors.push(item.title);
        }
      }

      setShowDuplicateModal(false);
      setExtractedEvidence([]);

      if (saved > 0) {
        toast.success(`Saved ${saved}/${total} evidence items${errors.length > 0 ? ` (${errors.length} failed)` : ''}`);
        if (onUpdate) onUpdate();

        // Coaching Mirror: show once per session if coaching about-them items were saved
        if (!coachingMirrorShownThisSession) {
          const coachingItems = extractedEvidence.filter(
            e => e.category === 'coaching' && e.direction === 'about-them'
          );
          if (coachingItems.length > 0) {
            const first = coachingItems[0];
            setCoachingMirrorPrompt({
              personName: first.subject || first.person || selectedPerson?.name || '',
              topic: first.title || 'coaching session',
              priority: first.priority || 'medium',
            });
            setCoachingMirrorShownThisSession(true);
          }
        }
      }

    } catch (error) {
      console.error('❌ Save process failed:', error);
      toast.error('Failed to save evidence. Check console.');
    } finally {
      setIsSaving(false);
    }
  };

  const copyPromptToClipboard = () => {
    navigator.clipboard.writeText(generatedPrompt);
    setPromptCopied(true);
    setTimeout(() => setPromptCopied(false), 2000);
  };

  const resetWorkflow = () => {
    setWorkflowStep('input');
    setRawNotes('');
    setGeneratedPrompt('');
    setClaudeOutput('');
    setExtractedEvidence([]);
    setShowDuplicateModal(false);
    setPromptCopied(false);
    setSavedDocument(undefined);
    setShowViewButton(false);
  };

  const headerColor = getVibrantColor(categoryColors.leadership, isVibrantMode);
  const headerBg = `${headerColor}${Math.round(getVibrantOpacity(isVibrantMode, isDark ? 0.15 : 0.1) * 255).toString(16).padStart(2, '0')}`;

  const saveCoachingMirrorEvidence = async () => {
    if (!coachingMirrorPrompt) return;
    try {
      await dataManager.addEvidenceAsync({
        title: `Coached ${coachingMirrorPrompt.personName} on ${coachingMirrorPrompt.topic}`,
        description: `Self-captured coaching evidence: coached ${coachingMirrorPrompt.personName}.`,
        category: 'coaching',
        direction: 'about-me',
        priority: coachingMirrorPrompt.priority,
        subject: 'Nitin Dutt Sharma',
        observer: coachingMirrorPrompt.personName,
        person: coachingMirrorPrompt.personName,
        date: new Date().toISOString().split('T')[0],
        impact: '',
        source: 'manual',
        tags: [],
        verified: true,
        promotionRelevance: 80,
      });
      setCoachingMirrorPrompt(null);
      if (onUpdate) onUpdate();
    } catch (err) {
      console.error('Failed to save coaching mirror evidence:', err);
    }
  };

  const surfaceCls = isDark ? 'bg-slate-800/50 border-slate-700/50' : 'bg-white/80 border-slate-200';

  return (
    <div className="flex flex-col gap-3 min-h-full">
      {/* Coaching Mirror Banner */}
      {coachingMirrorPrompt && (
        <div className={`p-4 rounded-xl border-l-4 border-yellow-500 flex items-start gap-3 ${isDark ? 'bg-yellow-500/10' : 'bg-yellow-50'}`}>
          <Lightbulb className="w-5 h-5 text-yellow-400 flex-shrink-0" />
          <div className="flex-1">
            <p className={`text-sm font-semibold ${isDark ? 'text-yellow-300' : 'text-yellow-800'}`}>
              Coaching captured for {coachingMirrorPrompt.personName}. Want to add a matching about-me coaching item?
            </p>
            <div className="flex gap-2 mt-2">
              <button
                onClick={saveCoachingMirrorEvidence}
                className="px-3 py-1.5 text-xs font-semibold bg-yellow-500 hover:bg-yellow-600 text-white rounded-lg transition-all"
              >
                Add my coaching evidence
              </button>
              <button
                onClick={() => setCoachingMirrorPrompt(null)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${isDark ? 'bg-slate-700 text-slate-300 hover:bg-slate-600' : 'bg-slate-200 text-slate-700 hover:bg-slate-300'}`}
              >
                Dismiss
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Compact Header */}
      <div className={`rounded-xl border overflow-hidden ${surfaceCls}`}>
        <div className={`px-4 py-3 flex items-center justify-between border-b bg-gradient-to-r ${isDark ? 'from-blue-600/30 to-purple-600/15 border-blue-500/40' : 'from-blue-100 to-purple-50 border-blue-300'}`}>
          <div className="flex items-center gap-2.5">
            <FileText className="w-4 h-4 flex-shrink-0 text-blue-400" />
            <div>
              <h2 className={`text-sm font-bold ${isDark ? 'text-slate-100' : 'text-slate-800'}`}>OneNote Intelligence Generator</h2>
              <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Generate → Paste → Extract → Save</p>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            {savedDocument && showViewButton && (
              <button onClick={() => window.dispatchEvent(new CustomEvent('navigate-to-tab', { detail: { tab: 'onenote-viewer' } }))}
                className="px-2.5 py-1 bg-green-600 hover:bg-green-700 text-white rounded-lg text-xs font-semibold flex items-center gap-1">
                <Eye className="w-3 h-3" /> View Library
              </button>
            )}
            {workflowStep !== 'input' && (
              <button onClick={resetWorkflow}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold flex items-center gap-1 ${isDark ? 'bg-slate-700 hover:bg-slate-600 text-slate-200' : 'bg-slate-200 hover:bg-slate-300 text-slate-700'}`}>
                <RefreshCw className="w-3 h-3" /> Reset
              </button>
            )}
          </div>
        </div>
        {/* Workflow Steps */}
        <div className="px-4 py-2 flex items-center gap-1.5">
          {[
            { step: 'input', icon: FileText, label: '1. Input' },
            { step: 'prompt-generated', icon: Sparkles, label: '2. Generate' },
            { step: 'output-pasted', icon: Copy, label: '3. Paste' },
            { step: 'extracted', icon: Check, label: '4. Save', success: true },
          ].map(({ step, icon: Icon, label, success }, i) => (
            <React.Fragment key={step}>
              {i > 0 && <ArrowRight className={`w-3 h-3 ${isDark ? 'text-slate-600' : 'text-slate-400'}`} />}
              <div className={`flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-semibold transition-all ${workflowStep === step ? (success ? 'bg-green-600 text-white' : 'bg-blue-600 text-white') : isDark ? 'bg-white/10 text-slate-400' : 'bg-slate-100 text-slate-500'}`}>
                <Icon className="w-3 h-3" />{label}
              </div>
            </React.Fragment>
          ))}
          {savedDocument && showViewButton && (
            <span className={`ml-1 text-xs flex items-center gap-1 ${isDark ? 'text-green-300' : 'text-green-600'} font-semibold`}>
              <CheckCircle2 className="w-3 h-3" /> Saved
            </span>
          )}
        </div>
      </div>

      {/* Step 1: Input Notes */}
      {workflowStep === 'input' && (
        <div className={`rounded-xl border overflow-hidden ${surfaceCls}`}>
          <div className={`px-4 py-2.5 border-b ${isDark ? 'border-slate-700/50 bg-blue-600/10' : 'border-slate-200 bg-blue-50'}`}>
            <p className={`text-xs font-semibold ${isDark ? 'text-blue-300' : 'text-blue-700'}`}>Step 1: Paste Your Raw Meeting Notes</p>
          </div>
          <div className="p-3 space-y-3">
            <div>
              <label className={`block text-xs font-semibold mb-1 ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>Who is this about?</label>
              <select value={selectedPersonId} onChange={(e) => setSelectedPersonId(e.target.value)}
                className={`w-full px-3 py-2 rounded-lg border text-sm ${isDark ? 'bg-slate-700 border-slate-600 text-slate-200' : 'bg-white border-slate-300 text-slate-900'}`}>
                <option value="">-- Select Person --</option>
                <optgroup label="Team 1:1s">{people.filter(p => p.category === 'team').map(person => <option key={person.id} value={person.id}>{person.name}</option>)}</optgroup>
                <optgroup label="Leadership">{people.filter(p => p.category === 'leadership').map(person => <option key={person.id} value={person.id}>{person.name}</option>)}</optgroup>
                <optgroup label="Peer Managers">{people.filter(p => p.category === 'peers').map(person => <option key={person.id} value={person.id}>{person.name}</option>)}</optgroup>
                <optgroup label="Stakeholders">{people.filter(p => p.category === 'stakeholders').map(person => <option key={person.id} value={person.id}>{person.name}</option>)}</optgroup>
              </select>
            </div>
            <textarea value={rawNotes} onChange={(e) => setRawNotes(e.target.value)}
              placeholder="Paste your raw meeting notes here..." rows={10}
              className={`w-full px-3 py-2 rounded-lg border font-mono text-sm ${isDark ? 'bg-slate-700 border-slate-600 text-slate-200 placeholder-slate-400' : 'bg-white border-slate-300 text-slate-900 placeholder-slate-500'}`}
            />
            <button onClick={generatePromptForClaude} disabled={!rawNotes.trim() || !selectedPersonId || isGenerating}
              className="w-full py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-semibold disabled:opacity-50 flex items-center justify-center gap-2">
              {isGenerating ? <><RefreshCw className="w-4 h-4 animate-spin" /> Generating...</> : <><Sparkles className="w-4 h-4" /> Generate Claude Prompt</>}
            </button>
          </div>
        </div>
      )}

      {/* Step 2: Generated Prompt */}
      {workflowStep === 'prompt-generated' && (
        <div className={`rounded-xl border overflow-hidden ${surfaceCls}`}>
          <div className={`px-4 py-2.5 border-b ${isDark ? 'border-slate-700/50 bg-blue-600/10' : 'border-slate-200 bg-blue-50'}`}>
            <p className={`text-xs font-semibold ${isDark ? 'text-blue-300' : 'text-blue-700'}`}>Step 2: Copy Prompt & Run in Claude</p>
          </div>
          <div className="p-3 space-y-3">
            <div className={`rounded-lg p-3 border ${isDark ? 'bg-slate-700/60 border-slate-600' : 'bg-slate-50 border-slate-200'}`}>
              <pre className={`text-xs whitespace-pre-wrap font-mono ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>{generatedPrompt}</pre>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button onClick={copyPromptToClipboard} className="py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-semibold flex items-center justify-center gap-1.5">
                {promptCopied ? <><Check className="w-3.5 h-3.5" /> Copied!</> : <><Copy className="w-3.5 h-3.5" /> Copy Prompt</>}
              </button>
              <button onClick={() => { copyPromptToClipboard(); window.open('https://claude.ai/new', '_blank'); }}
                className="py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg text-sm font-semibold flex items-center justify-center gap-1.5">
                <Brain className="w-3.5 h-3.5" /> Open Claude.ai
              </button>
            </div>
            <button onClick={() => setWorkflowStep('output-pasted')}
              className="w-full py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg text-sm font-semibold flex items-center justify-center gap-1.5">
              <ArrowRight className="w-3.5 h-3.5" /> Continue to Step 3
            </button>
          </div>
        </div>
      )}

      {/* Step 3: Paste Claude Output */}
      {workflowStep === 'output-pasted' && (
        <div className={`rounded-xl border overflow-hidden ${surfaceCls}`}>
          <div className={`px-4 py-2.5 border-b ${isDark ? 'border-slate-700/50 bg-purple-600/10' : 'border-slate-200 bg-purple-50'}`}>
            <p className={`text-xs font-semibold ${isDark ? 'text-purple-300' : 'text-purple-700'}`}>Step 3: Paste Claude's Output</p>
          </div>
          <div className="p-3 space-y-3">
            <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Paste the complete output from Claude — including markdown OneNote content and JSON evidence data.</p>
            <textarea value={claudeOutput} onChange={(e) => setClaudeOutput(e.target.value)}
              placeholder="Paste Claude's complete output here..." rows={12}
              className={`w-full px-3 py-2 rounded-lg border font-mono text-sm ${isDark ? 'bg-slate-700 border-slate-600 text-slate-200' : 'bg-white border-slate-300 text-slate-900'}`}
            />
            <div className="flex gap-2">
              <button onClick={() => setWorkflowStep('prompt-generated')}
                className={`px-4 py-2 border rounded-lg text-sm font-semibold flex items-center gap-1.5 ${isDark ? 'border-slate-600 text-slate-300 hover:bg-white/5' : 'border-slate-300 text-slate-700 hover:bg-slate-50'}`}>
                <ArrowRight className="w-3.5 h-3.5 rotate-180" /> Back
              </button>
              <button onClick={extractEvidenceFromOutput} disabled={!claudeOutput.trim() || isExtracting}
                className="flex-1 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg text-sm font-semibold disabled:opacity-50 flex items-center justify-center gap-1.5">
                {isExtracting ? <><RefreshCw className="w-3.5 h-3.5 animate-spin" /> Extracting...</> : <><Brain className="w-3.5 h-3.5" /> Extract Evidence & Save</>}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Evidence Modal */}
      {showDuplicateModal && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4 backdrop-blur-sm">
          <div className={`rounded-xl p-5 max-w-2xl w-full border shadow-2xl ${isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'}`}>
            <h3 className={`text-sm font-bold mb-3 ${isDark ? 'text-slate-100' : 'text-slate-800'}`}>
              Evidence Extraction Results
            </h3>

            {duplicateInfo.newItems.length > 0 && (
              <div className="mb-4">
                <h4 className={`text-xs font-semibold mb-2 flex items-center gap-1.5 ${isDark ? 'text-green-300' : 'text-green-700'}`}>
                  <Sparkles className="w-3.5 h-3.5" /> New Items ({duplicateInfo.newItems.length}):
                </h4>
                <div className="space-y-1.5">
                  {duplicateInfo.newItems.map((item, idx) => (
                    <div key={idx} className={`p-3 rounded-lg border ${isDark ? 'bg-green-900/20 border-green-700/50' : 'bg-green-50 border-green-200'
                      }`}>
                      <div className="flex items-center gap-2 mb-1">
                        <span className={`text-xs font-bold uppercase px-2 py-0.5 rounded ${isDark ? 'bg-blue-600 text-white' : 'bg-blue-500 text-white'
                          }`}>{item.category}</span>
                        <span className={`font-medium ${isDark ? 'text-slate-100' : 'text-slate-800'}`}>{item.title}</span>
                      </div>
                      <p className={`text-xs flex items-center gap-1 ${isDark ? 'text-slate-400' : 'text-slate-600'}`}><Calendar className="w-3 h-3" /> {item.date}</p>
                      {item.tags?.includes('trust-signal') && (
                        <p className={`text-xs mt-1 flex items-center gap-1 ${isDark ? 'text-green-400' : 'text-green-600'}`}><Handshake className="w-3 h-3" /> Trust Signal</p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {duplicateInfo.alreadySaved.length > 0 && (
              <div className="mb-4">
                <h4 className={`text-xs font-semibold mb-2 flex items-center gap-1.5 ${isDark ? 'text-yellow-300' : 'text-yellow-700'}`}>
                  <AlertTriangle className="w-3.5 h-3.5" /> Already Saved ({duplicateInfo.alreadySaved.length}):
                </h4>
                <div className="space-y-1">
                  {duplicateInfo.alreadySaved.map((item, idx) => (
                    <div key={idx} className={`p-2 rounded-lg ${isDark ? 'bg-yellow-900/20 border border-yellow-700/50' : 'bg-yellow-50 border border-yellow-200'
                      }`}>
                      <span className={`text-sm ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>{item.title}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="flex gap-2 mt-2">
              <button onClick={() => { setShowDuplicateModal(false); setWorkflowStep('output-pasted'); }}
                className={`px-4 py-2 border rounded-lg text-sm font-semibold ${isDark ? 'border-slate-600 text-slate-300 hover:bg-white/5' : 'border-slate-300 text-slate-700 hover:bg-slate-50'}`}>
                Cancel
              </button>
              <button onClick={saveExtractedEvidence} disabled={duplicateInfo.newItems.length === 0 || isSaving}
                className="flex-1 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg text-sm font-semibold disabled:opacity-50">
                {isSaving ? 'Saving...' : `Save ${duplicateInfo.newItems.length} New Items`}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default OneNote;