import { Person } from '../types';
import { useState } from 'react';
import { useTheme } from '../context/ThemeContext';
import { dataManager } from '../services/dataManager';
import { useToast } from '../hooks/useToast';
import { promptLibraryService } from '../services/promptLibraryService';
import { categoryColors, uiColors } from '../constants/colors';
import { getVibrantColor, getVibrantGlow } from '../utils/d3-helpers';

interface CommunicationProps {
  people: Person[];
  onUpdate?: () => void;
}

type CommunicationMode = 'respond' | 'rephrase' | 'reword';
type CommunicationContext = 'slack-dm' | 'slack-channel' | 'gitlab' | 'email' | 'general';

const Communication = ({ people, onUpdate }: CommunicationProps) => {
  const { isDark, isVibrantMode } = useTheme();
  const { toast } = useToast();
  const [mode, setMode] = useState<CommunicationMode>('respond');
  const [context, setContext] = useState<CommunicationContext>('general');
  const [selectedPerson, setSelectedPerson] = useState<string>('');
  const [messageInput, setMessageInput] = useState<string>('');
  const [draftInput, setDraftInput] = useState<string>('');
  const [generatedPrompt, setGeneratedPrompt] = useState<string>('');
  const [generatedResponse, setGeneratedResponse] = useState<string>('');

  const getPersonContext = (personName: string): Person | null => {
    return people.find(p => p.name === personName) || null;
  };

  const getContextGuidance = (ctx: CommunicationContext): string => {
    switch (ctx) {
      case 'slack-dm':
        return `CONTEXT: Slack Direct Message
- More casual and direct
- Can use emojis appropriately
- Conversational tone while maintaining professionalism
- Focus on quick, clear communication`;
      
      case 'slack-channel':
        return `CONTEXT: Slack Public Channel
- Professional but approachable
- Visible to wider team - represents you publicly
- Clear and concise
- Collaborative team tone
- Consider audience beyond direct recipient`;
      
      case 'gitlab':
        return `CONTEXT: GitLab Issue/MR Comment
- Technical and precise
- Permanent documentation - others will reference this
- Clear reasoning and technical depth
- Professional technical communication
- Action-oriented and constructive
- Include context for future readers
- Blameless culture - focus on solutions, not fault`;
      
      case 'email':
        return `CONTEXT: Email
- Formal and structured
- Clear subject line thinking
- Professional business communication
- Well-organized with proper greeting/closing
- Appropriate level of detail`;
      
      default:
        return `CONTEXT: General message`;
    }
  };

  const generatePrompt = () => {
    if (!messageInput.trim() && mode !== 'reword') {
      toast.warning('Please enter a message');
      return;
    }

    const person = selectedPerson ? getPersonContext(selectedPerson) : null;
    const contextGuidance = getContextGuidance(context);

    let prompt = '';

    const communicationStyle = `YOUR COMMUNICATION STYLE (Always apply these qualities):

Core Qualities:
- Positive: Solution-oriented, appreciative, encouraging
- Collaborative: Team-focused, inclusive, open to input
- Proactive: Forward-thinking, taking initiative, anticipating needs
- Astute: Technically informed, thoughtful, showing good judgment
- Engaging: Clear, approachable, conversational (not corporate-speak)
- Supportive: Coaching mindset, helping others grow, mentoring tone
- Mature: Senior manager-level composure, strategic perspective, measured tone
- Accountable: Taking ownership, transparent about challenges, follow-through focused
- Humble confidence: Balance confidence with openness to learning
- Trust-building: Every message builds credibility and demonstrates reliability
- Succinct: Clear and concise, respect recipient's time
- Transparent: Honest about challenges and blockers, no hiding problems
- Blameless: Focus on solutions and learning, not fault-finding

Key Principles:
- "Technical leader who manages, not manager who coordinates"
- Demonstrate Senior Manager thinking (strategic, not just tactical)
- Build credibility through hands-on technical depth
- Show you're earning trust and respect daily`;

    if (mode === 'respond') {
      prompt = `You are helping draft a response for Nitin Dutt Sharma, SRE Manager at GitLab.

${communicationStyle}

${contextGuidance}

${person ? `RESPONDING TO: ${person.name} (${person.role})
RELATIONSHIP CONTEXT: Score ${person.score}%, ${
  person.score >= 85 
    ? 'strong relationship - confident and collaborative tone' 
    : person.score >= 70 
    ? 'solid foundation - maintain professional partnership tone' 
    : 'needs attention - particularly attentive to building trust'
}

STRATEGIC APPROACH FOR ${person.name}:
${person.score < 75 ? '- Focus on trust-building and reliability\n' : ''}${person.score >= 85 ? '- Can be more direct and strategic\n' : ''}${person.category === 'leadership' ? '- Demonstrate senior manager thinking (bring proposals, not just questions)\n' : ''}${person.category === 'team' ? '- Supportive and coaching tone, celebrate growth\n' : ''}${person.category === 'peers' ? '- Collaborative partnership, offer to help\n' : ''}` : 'RESPONDING TO: General message\n'}

ORIGINAL MESSAGE:
${messageInput}

${draftInput ? `NITIN'S DRAFT THOUGHTS:\n${draftInput}\n\n` : ''}

Generate a professional response that:
1. Applies all of Nitin's communication style qualities
2. ${person && person.score < 75 ? 'Is particularly attentive to building trust' : 'Is confident and collaborative'}
3. Shows strategic thinking where appropriate
4. Maintains humble confidence (as new manager building credibility)
5. ${person?.category === 'leadership' ? 'Demonstrates senior manager maturity' : 'Is professionally appropriate'}
6. Adapts appropriately to ${context} context
7. Is succinct and respects recipient's time
8. Is transparent about any challenges mentioned
9. ${context === 'gitlab' ? 'Maintains blameless culture (solution-focused, not fault-finding)' : 'Focuses on solutions'}

Generate the response now.`;

    } else if (mode === 'rephrase') {
      prompt = `Improve this message while maintaining the same meaning and intent.

${communicationStyle}

${contextGuidance}

${person ? `CONTEXT: This message is for ${person.name} (${person.role})
Relationship score: ${person.score}%
${person.score < 75 ? 'Focus on trust-building tone' : 'Maintain confident professional tone'}
` : ''}

ORIGINAL MESSAGE:
${messageInput}

${draftInput ? `SPECIFIC GUIDANCE: ${draftInput}\n\n` : ''}

Improve the message by:
1. Applying all of Nitin's communication style qualities
2. Removing any defensive or negative phrasing
3. Making it more collaborative and positive
4. Maintaining the core message and intent
5. Ensuring senior manager-level professionalism
6. Making it more succinct (remove redundancy)
7. Ensuring transparency about challenges
8. ${context === 'gitlab' ? 'Maintaining blameless culture' : 'Staying solution-focused'}
9. Adapting appropriately to ${context} context

Generate the improved version now.`;

    } else {
      prompt = `Reword this message to adjust the tone.

${communicationStyle}

${contextGuidance}

ORIGINAL MESSAGE:
${messageInput}

${draftInput ? `DESIRED TONE ADJUSTMENT: ${draftInput}` : 'Make it more professional and collaborative while maintaining the same content.'}

Reword the message by:
1. Adjusting formality level as requested
2. Maintaining all key points and information
3. Applying Nitin's communication style
4. Keeping the same core message
5. Being succinct and clear
6. Adapting appropriately to ${context} context

Generate the reworded version now.`;
    }

    return prompt;
  };

  const handleGenerate = async () => {
    const prompt = generatePrompt();
    if (!prompt) return;

    setGeneratedPrompt(prompt);

    try {
      await navigator.clipboard.writeText(prompt);
      window.open('https://claude.ai/new', '_blank');
      toast.info('Prompt copied — paste in Claude, then come back and paste the response below');
    } catch (error) {
      console.error('Error:', error);
      toast.error('Failed to copy prompt. Please copy manually.');
    }
  };

  const handleCopyResponse = async () => {
    try {
      await navigator.clipboard.writeText(generatedResponse);
      toast.success('Response copied to clipboard');
    } catch (error) {
      console.error('Failed to copy:', error);
      toast.error('Failed to copy. Please copy manually.');
    }
  };

  const handlePasteResponse = (text: string) => {
    setGeneratedResponse(text);
  };

  const handleSaveAsEvidence = () => {
    if (!generatedResponse) return;

    if (confirm('💾 Save this communication as Evidence?\n\nThis will create a Leadership evidence item demonstrating your communication skills.')) {
      dataManager.addEvidence({
        title: `Communication: ${mode} via ${context}${selectedPerson ? ` with ${selectedPerson}` : ''}`,
        description: generatedResponse.substring(0, 250) + (generatedResponse.length > 250 ? '...' : ''),
        impact: `Effective ${context} communication demonstrating ${
          context === 'gitlab' ? 'technical collaboration and code review skills' :
          context === 'slack-channel' ? 'team leadership and visibility' :
          context === 'email' ? 'stakeholder management' :
          'professional communication'
        }`,
        category: 'leadership',
        priority: 'medium',
        date: new Date().toISOString().split('T')[0],
        source: 'communication-assistant',
        direction: 'about-me',
        subject: 'Nitin Dutt Sharma',
        observer: 'Self',
        tags: ['communication', context, mode],
        verified: false,
        promotionRelevance: 50,
        person: selectedPerson || undefined
      });
      
      if (onUpdate) onUpdate();
      toast.success('Evidence created! Check Evidence Portfolio to see it.');
    }
  };

  const surfaceCls = isDark ? 'bg-slate-800/50 border-slate-700/50' : 'bg-white/80 border-slate-200';

  return (
    <div className="flex flex-col gap-3 min-h-full">
      {/* Compact Header */}
      <div className={`rounded-xl border overflow-hidden ${surfaceCls}`}>
        <div className={`px-4 py-3 flex items-center gap-2.5 border-b bg-gradient-to-r ${isDark ? 'from-purple-600/30 to-pink-600/15 border-purple-500/40' : 'from-purple-100 to-pink-50 border-purple-300'}`}>
          <span className="text-base">💬</span>
          <div>
            <h2 className={`text-sm font-bold ${isDark ? 'text-slate-100' : 'text-slate-800'}`}>Communication Assistant</h2>
            <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Draft messages with your communication style</p>
          </div>
        </div>
      </div>

      {/* Mode + Context in one card */}
      <div className={`rounded-xl border overflow-hidden ${surfaceCls}`}>
        <div className="p-3 space-y-3">
          <div>
            <p className={`text-xs font-semibold mb-1.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Select Mode</p>
            <div className="grid grid-cols-3 gap-2">
              {[
                { id: 'respond' as CommunicationMode, icon: '↩️', title: 'Respond', desc: 'Reply to message' },
                { id: 'rephrase' as CommunicationMode, icon: '✨', title: 'Rephrase', desc: 'Improve draft' },
                { id: 'reword' as CommunicationMode, icon: '🔄', title: 'Reword', desc: 'Change tone' }
              ].map(modeOption => (
                <button key={modeOption.id} onClick={() => setMode(modeOption.id)}
                  className={`p-2.5 rounded-lg border text-left ${mode === modeOption.id ? isDark ? 'border-blue-500 bg-blue-900/30' : 'border-blue-600 bg-blue-50' : isDark ? 'border-slate-700 bg-slate-800 hover:border-slate-600' : 'border-slate-200 bg-white hover:border-slate-300'}`}>
                  <div className="text-lg mb-1">{modeOption.icon}</div>
                  <div className={`text-xs font-bold ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>{modeOption.title}</div>
                  <div className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{modeOption.desc}</div>
                </button>
              ))}
            </div>
          </div>
          <div>
            <p className={`text-xs font-semibold mb-1.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Where are you posting this?</p>
            <div className="grid grid-cols-5 gap-2">
              {[
                { id: 'slack-dm' as CommunicationContext, icon: '💬', label: 'Slack DM' },
                { id: 'slack-channel' as CommunicationContext, icon: '📢', label: 'Channel' },
                { id: 'gitlab' as CommunicationContext, icon: '🦊', label: 'GitLab' },
                { id: 'email' as CommunicationContext, icon: '📧', label: 'Email' },
                { id: 'general' as CommunicationContext, icon: '📝', label: 'General' }
              ].map(ctx => (
                <button key={ctx.id} onClick={() => setContext(ctx.id)}
                  className={`p-2 rounded-lg border text-center ${context === ctx.id ? isDark ? 'border-purple-500 bg-purple-900/30' : 'border-purple-600 bg-purple-50' : isDark ? 'border-slate-700 bg-slate-800 hover:border-slate-600' : 'border-slate-200 bg-white hover:border-slate-300'}`}>
                  <div className="text-base">{ctx.icon}</div>
                  <div className={`text-xs font-semibold mt-0.5 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>{ctx.label}</div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Person Selection + Inputs + Generate */}
      <div className={`rounded-xl border overflow-hidden ${surfaceCls}`}>
        <div className="p-3 space-y-3">
          {mode === 'respond' && (
            <div>
              <label className={`block text-xs font-semibold mb-1 ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>Who are you responding to? (Optional)</label>
              <select value={selectedPerson} onChange={(e) => setSelectedPerson(e.target.value)}
                className={`w-full px-3 py-2 border rounded-lg text-sm ${isDark ? 'bg-slate-700 border-slate-600 text-slate-200' : 'bg-white border-slate-300 text-slate-900'}`}>
                <option value="">-- General message --</option>
                {people.map(person => (
                  <option key={person.name} value={person.name}>{person.name} ({person.role}) - {person.score}%</option>
                ))}
              </select>
              {selectedPerson && (() => {
                const person = getPersonContext(selectedPerson);
                return person && (
                  <div className={`mt-1.5 px-3 py-1.5 rounded-lg text-xs ${isDark ? 'bg-blue-900/20' : 'bg-blue-50'}`}>
                    <span className={isDark ? 'text-slate-300' : 'text-slate-700'}>
                      Health: {person.score}% — {person.score >= 85 ? '🟢 Strong' : person.score >= 70 ? '🟡 Solid' : '🔴 Needs attention'}
                    </span>
                  </div>
                );
              })()}
            </div>
          )}
          <div>
            <label className={`block text-xs font-semibold mb-1 ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
              {mode === 'respond' ? '📨 Message to Respond To' : '📝 Your Message'}
            </label>
            <textarea value={messageInput} onChange={(e) => setMessageInput(e.target.value)}
              className={`w-full px-3 py-2 border rounded-lg font-mono text-sm ${isDark ? 'bg-slate-700 border-slate-600 text-slate-200 placeholder-slate-500' : 'bg-white border-slate-300 text-slate-900'}`}
              rows={6}
              placeholder={mode === 'respond' ? 'Paste the message or thread...' : 'Paste your draft message here...'}
            />
          </div>
          <div>
            <label className={`block text-xs font-semibold mb-1 ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
              {mode === 'respond' ? '💭 Draft Thoughts (Optional)' : mode === 'rephrase' ? '💡 Specific Guidance (Optional)' : '🎯 Desired Tone Change'}
            </label>
            <textarea value={draftInput} onChange={(e) => setDraftInput(e.target.value)}
              className={`w-full px-3 py-2 border rounded-lg text-sm ${isDark ? 'bg-slate-700 border-slate-600 text-slate-200 placeholder-slate-500' : 'bg-white border-slate-300 text-slate-900'}`}
              rows={3}
              placeholder={mode === 'respond' ? 'Any thoughts to include?' : mode === 'rephrase' ? 'Specific improvements? e.g. "less defensive"' : 'How should tone change? e.g. "more formal"'}
            />
          </div>
          <button onClick={handleGenerate} className="w-full py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg text-sm font-semibold shadow-sm">
            ✨ Generate {mode === 'respond' ? 'Response' : mode === 'rephrase' ? 'Improved Version' : 'Reworded Version'}
          </button>
        </div>
      </div>

      {/* Generated Prompt + Paste Response */}
      {generatedPrompt && (
        <div className={`rounded-xl border overflow-hidden ${surfaceCls}`}>
          <div className={`px-4 py-3 flex items-center justify-between border-b bg-gradient-to-r ${isDark ? 'from-purple-600/20 to-pink-600/10 border-purple-500/30' : 'from-purple-50 to-pink-50 border-purple-200'}`}>
            <span className={`text-xs font-semibold ${isDark ? 'text-purple-300' : 'text-purple-700'}`}>📋 Prompt for Claude.ai</span>
            <button onClick={() => { navigator.clipboard.writeText(generatedPrompt); toast.success('Prompt copied!'); }}
              className="px-2.5 py-1 bg-purple-600 hover:bg-purple-700 text-white rounded-lg text-xs font-semibold">
              Copy Prompt
            </button>
          </div>
          <div className="p-3 space-y-3">
            <div className={`p-3 border rounded-lg ${isDark ? 'bg-slate-700/60 border-slate-600' : 'bg-slate-50 border-slate-300'}`}>
              <pre className={`text-xs whitespace-pre-wrap font-mono ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>{generatedPrompt}</pre>
            </div>
            <div>
              <label className={`block text-xs font-semibold mb-1 ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>📥 Paste Claude's Response</label>
              <textarea
                className={`w-full px-3 py-2 border rounded-lg font-mono text-sm ${isDark ? 'bg-slate-700 border-green-500/50 text-slate-200 placeholder-slate-500' : 'bg-white border-green-300 text-slate-900'}`}
                rows={8}
                placeholder="Paste Claude's generated response here..."
                value={generatedResponse}
                onPaste={(e) => { const text = e.clipboardData.getData('text'); handlePasteResponse(text); }}
                onChange={(e) => handlePasteResponse(e.target.value)}
              />
            </div>
          </div>
        </div>
      )}

      {/* Final Response Display */}
      {generatedResponse && (
        <div className={`rounded-xl border overflow-hidden ${surfaceCls}`}>
          <div className={`px-4 py-3 flex items-center justify-between border-b bg-gradient-to-r ${isDark ? 'from-green-600/20 to-teal-600/10 border-green-500/30' : 'from-green-50 to-teal-50 border-green-200'}`}>
            <span className={`text-xs font-semibold ${isDark ? 'text-green-300' : 'text-green-700'}`}>
              ✅ Ready for {context === 'slack-dm' ? 'Slack DM' : context === 'slack-channel' ? 'Slack Channel' : context === 'gitlab' ? 'GitLab' : context === 'email' ? 'Email' : 'Use'}
            </span>
            <button onClick={handleCopyResponse} className="px-2.5 py-1 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold">
              📋 Copy
            </button>
          </div>
          <div className="p-3 space-y-2">
            <div className={`p-3 border rounded-lg ${isDark ? 'bg-green-900/20 border-green-500/30' : 'bg-green-50 border-green-300'}`}>
              <pre className={`text-sm whitespace-pre-wrap ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>{generatedResponse}</pre>
            </div>
            <div className={`p-2.5 rounded-lg border-l-4 border-purple-500 ${isDark ? 'bg-purple-900/20' : 'bg-purple-50'}`}>
              <p className={`text-xs font-semibold mb-1 ${isDark ? 'text-purple-400' : 'text-purple-900'}`}>💡 Save as Evidence?</p>
              <button onClick={handleSaveAsEvidence} className="px-3 py-1 bg-purple-600 hover:bg-purple-700 text-white rounded-lg text-xs font-semibold">
                💾 Save as Evidence
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Communication Style Reference */}
      <div className={`rounded-xl border overflow-hidden ${surfaceCls}`}>
        <div className={`px-4 py-2 border-b ${isDark ? 'border-slate-700/50' : 'border-slate-200'}`}>
          <p className={`text-xs font-semibold ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>📚 Your Communication Style</p>
        </div>
        <div className="p-3 grid grid-cols-3 md:grid-cols-5 gap-2">
          {[
            { label: 'Positive', desc: 'Solution-oriented', color: 'text-blue-600' },
            { label: 'Collaborative', desc: 'Team-focused', color: 'text-green-600' },
            { label: 'Proactive', desc: 'Forward-thinking', color: 'text-purple-600' },
            { label: 'Trust-building', desc: 'Reliable', color: 'text-orange-600' },
            { label: 'Succinct', desc: 'Clear & concise', color: 'text-red-600' },
            { label: 'Transparent', desc: 'Honest & open', color: 'text-teal-600' },
            { label: 'Blameless', desc: 'Solution-focused', color: 'text-indigo-600' },
            { label: 'Astute', desc: 'Thoughtful', color: 'text-slate-600' },
            { label: 'Humble Confidence', desc: 'Balanced', color: 'text-pink-600' }
          ].map((style, idx) => (
            <div key={idx} className={`p-2 rounded-lg border ${isDark ? 'border-slate-700 bg-slate-800/40' : 'border-slate-200 bg-white'}`}>
              <div className={`text-xs font-semibold ${style.color}`}>{style.label}</div>
              <div className={`text-xs ${isDark ? 'text-slate-500' : 'text-slate-500'}`}>{style.desc}</div>
            </div>
          ))}
        </div>
      </div>

    </div>
  );
};

export default Communication;
