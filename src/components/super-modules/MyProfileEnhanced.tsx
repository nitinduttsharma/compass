// src/components/super-modules/MyProfileEnhanced.tsx
// v2.1.1 - Full version with modals and expandable achievements

import React, { useState, useEffect } from 'react';
import { useTheme } from '../../context/ThemeContext';
import { dataManager } from '../../services/dataManager';
import { analyzeProfile } from '../../services/intelligenceAnalyzer';
import { Evidence, Person } from '../../types';
import { statusColors, categoryColors } from '../../constants/colors';
import { getVibrantColor } from '../../utils/d3-helpers';
import UnifiedCard from '../ui/UnifiedCard';
import Button from '../ui/Button';
import { Eye, Target, Settings, Users, Brain, Rocket, AlertTriangle } from 'lucide-react';

interface MyProfileEnhancedProps {
    people: Person[];
}

const MyProfileEnhanced: React.FC<MyProfileEnhancedProps> = ({ people }) => {
    const { isDark, isVibrantMode } = useTheme();
    const [evidence, setEvidence] = useState<Evidence[]>([]);
    const [showEffModal, setShowEffModal] = useState(false);
    const [showSkillsModal, setShowSkillsModal] = useState(false);
    const [showAllAchievements, setShowAllAchievements] = useState(false);

    useEffect(() => {
        loadData();
        const handleUpdate = () => loadData();
        window.addEventListener('data-updated', handleUpdate);
        return () => window.removeEventListener('data-updated', handleUpdate);
    }, []);

    const loadData = async () => {
        try {
            const ev = await dataManager.getAllEvidence();
            setEvidence(ev);
        } catch (err) {
            console.error('Failed to load evidence:', err);
        }
    };

    const profileIntel = analyzeProfile(evidence, people);

    const getTrafficColor = (status: string) => {
        if (status === 'strong') return getVibrantColor(statusColors.success, isVibrantMode);
        if (status === 'building') return getVibrantColor(statusColors.warning, isVibrantMode);
        return getVibrantColor(statusColors.error, isVibrantMode);
    };

    const skills = [
        { skill: 'Git/GitLab', status: 'strong', emoji: '🟢', evidenceText: 'Brendan deep-dives (3 videos)', count: evidence.filter(e => e.description.toLowerCase().includes('git')).length },
        { skill: 'Observability', status: 'strong', emoji: '🟢', evidenceText: '24-year expertise (STRENGTH!)', count: evidence.filter(e => e.description.toLowerCase().includes('observability')).length },
        { skill: 'GDCMOC', status: 'building', emoji: '🟡', evidenceText: 'Shadow rotation insights', count: evidence.filter(e => e.description.toLowerCase().includes('gdcmoc') || e.description.toLowerCase().includes('incident')).length },
        { skill: 'Rate Limiting', status: 'strong', emoji: '🟢', evidenceText: 'Corey DRI support (Q4)', count: evidence.filter(e => e.description.toLowerCase().includes('rate')).length },
        { skill: 'Go', status: 'building', emoji: '🟡', evidenceText: 'Code reading, small fixes', count: evidence.filter(e => e.description.toLowerCase().includes('go ')).length },
        { skill: 'Ruby', status: 'building', emoji: '🟡', evidenceText: 'Rails debugging support', count: evidence.filter(e => e.description.toLowerCase().includes('ruby')).length },
        { skill: 'Kubernetes', status: 'strong', emoji: '🟢', evidenceText: 'Prior 250+ EKS clusters', count: evidence.filter(e => e.description.toLowerCase().includes('k8s') || e.description.toLowerCase().includes('kubernetes')).length },
        { skill: 'Security', status: 'strong', emoji: '🟢', evidenceText: 'SOC2, FedRAMP background', count: evidence.filter(e => e.description.toLowerCase().includes('security')).length }
    ];

    return (
        <div className="space-y-6 pb-8">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <LeadershipEffectivenessCard
                    effectiveness={profileIntel.effectiveness}
                    onShowDetail={() => setShowEffModal(true)}
                    isDark={isDark}
                    isVibrantMode={isVibrantMode}
                    getTrafficColor={getTrafficColor}
                />

                <PlatformSkillsCard
                    skills={skills}
                    onShowDetail={() => setShowSkillsModal(true)}
                    isDark={isDark}
                    isVibrantMode={isVibrantMode}
                    getTrafficColor={getTrafficColor}
                />
            </div>

            <EvidencePatternsSection
                patterns={profileIntel.evidencePatterns}
                isDark={isDark}
                isVibrantMode={isVibrantMode}
            />

            <TopAchievementsSection
                achievements={profileIntel.topAchievements}
                showAllAchievements={showAllAchievements}
                setShowAllAchievements={setShowAllAchievements}
                isDark={isDark}
                isVibrantMode={isVibrantMode}
            />

            {/* FIX: Modals */}
            {showEffModal && (
                <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50" onClick={() => setShowEffModal(false)}>
                    <div className={`max-w-4xl max-h-[90vh] overflow-y-auto m-4 rounded-xl p-8 ${isDark ? 'bg-slate-800' : 'bg-white'}`} onClick={e => e.stopPropagation()}>
                        <div className="flex justify-between mb-6">
                            <h2 className="text-2xl font-bold">Leadership Effectiveness</h2>
                            <button onClick={() => setShowEffModal(false)} className="text-2xl hover:text-slate-400">✕</button>
                        </div>
                        {Object.entries(profileIntel.effectiveness).map(([key, data]: [string, any]) => (
                            <div key={key} className="mb-6 p-6 bg-slate-700/40 rounded-lg">
                                <div className="flex justify-between mb-4">
                                    <h3 className="text-xl font-bold capitalize">{key.replace(/([A-Z])/g, ' $1')}</h3>
                                    <span className="w-4 h-4 rounded-full mt-1 flex-shrink-0" style={{ backgroundColor: getTrafficColor(data.status) }} />
                                </div>
                                {data.strength && <div className="mb-2"><strong>Strength:</strong> {data.strength}</div>}
                                {data.growing && <div className="mb-2"><strong>Growing:</strong> {data.growing}</div>}
                                {data.opportunity && <div className="mb-2"><strong>Opportunity:</strong> {data.opportunity}</div>}
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {showSkillsModal && (
                <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50" onClick={() => setShowSkillsModal(false)}>
                    <div className={`max-w-4xl max-h-[90vh] overflow-y-auto m-4 rounded-xl p-8 ${isDark ? 'bg-slate-800' : 'bg-white'}`} onClick={e => e.stopPropagation()}>
                        <div className="flex justify-between mb-6">
                            <h2 className="text-2xl font-bold">Platform Skills</h2>
                            <button onClick={() => setShowSkillsModal(false)} className="text-2xl hover:text-slate-400">✕</button>
                        </div>
                        {skills.map(s => (
                            <div key={s.skill} className="p-4 mb-4 bg-slate-700/40 rounded-lg">
                                <div className="flex justify-between mb-3">
                                    <h3 className="text-lg font-bold">{s.skill}</h3>
                                    <span className="w-3 h-3 rounded-full mt-1 flex-shrink-0" style={{ backgroundColor: getTrafficColor(s.status) }} />
                                </div>
                                <div><strong>Evidence:</strong> {s.evidenceText}</div>
                                <div className="text-sm text-slate-400 mt-2">{s.count} items</div>
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
};

const LeadershipEffectivenessCard: React.FC<any> = ({ effectiveness, onShowDetail, isDark, isVibrantMode, getTrafficColor }) => {
    const areas = [
        { Icon: Target, label: 'Overall', traffic: effectiveness.overall },
        { Icon: Settings, label: 'Technical', traffic: effectiveness.technical },
        { Icon: Users, label: 'Team Dev', traffic: effectiveness.teamDev },
        { Icon: Brain, label: 'Strategic', traffic: effectiveness.strategic },
        { Icon: Rocket, label: 'Delivery', traffic: effectiveness.delivery }
    ];

    return (
        <UnifiedCard variant="elevated" className="h-full">
            <h2 className={`text-xl font-bold mb-4 ${isDark ? 'text-slate-100' : 'text-slate-800'}`}>
                Leadership Effectiveness
            </h2>
            <div className="space-y-2 mb-6">
                {areas.map((area, index) => (
                    <div key={index} className={`flex items-center justify-between p-3 rounded-lg ${isDark ? 'bg-slate-800/30' : 'bg-slate-50'}`}>
                        <div className="flex items-center gap-2">
                            <area.Icon className={`w-4 h-4 ${isDark ? 'text-slate-400' : 'text-slate-500'}`} />
                            <span className={`text-sm font-medium ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>{area.label}</span>
                        </div>
                        <div className="flex items-center gap-2">
                            <span className="w-3 h-3 rounded-full flex-shrink-0" style={{ backgroundColor: getTrafficColor(area.traffic.status) }} />
                            <span className="text-sm font-semibold" style={{ color: getTrafficColor(area.traffic.status) }}>{area.traffic.label}</span>
                        </div>
                    </div>
                ))}
            </div>
            <Button variant="secondary" size="sm" fullWidth icon={<Eye />} onClick={onShowDetail}>View Full Details</Button>
        </UnifiedCard>
    );
};

const PlatformSkillsCard: React.FC<any> = ({ skills, onShowDetail, isDark, isVibrantMode, getTrafficColor }) => {
    return (
        <UnifiedCard variant="elevated" className="h-full">
            <h2 className={`text-xl font-bold mb-4 ${isDark ? 'text-slate-100' : 'text-slate-800'}`}>Platform Skills</h2>
            <div className="space-y-2 mb-6 max-h-[400px] overflow-y-auto">
                {skills.map((skill: any, index: number) => (
                    <div key={index} className={`flex items-center justify-between p-3 rounded-lg ${isDark ? 'bg-slate-800/30' : 'bg-slate-50'}`}>
                        <div className="flex-1">
                            <div className={`text-sm font-medium ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>{skill.skill}</div>
                            <div className={`text-xs mt-1 ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>{skill.evidenceText} • {skill.count} items</div>
                        </div>
                        <div className="flex items-center gap-2 ml-3">
                            <span className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: getTrafficColor(skill.status) }} />
                            <span className="text-xs font-semibold whitespace-nowrap" style={{ color: getTrafficColor(skill.status) }}>{skill.status === 'strong' ? 'Strong' : 'Building'}</span>
                        </div>
                    </div>
                ))}
            </div>
            <Button variant="secondary" size="sm" fullWidth icon={<Eye />} onClick={onShowDetail}>View Full Details</Button>
        </UnifiedCard>
    );
};

const EvidencePatternsSection: React.FC<any> = ({ patterns, isDark, isVibrantMode }) => {
    const getCategoryColour = (category: string): string => {
        const map: Record<string, string> = {
            technical:  categoryColors.technical,
            coaching:   categoryColors.coaching,
            strategic:  categoryColors.strategic,
            delivery:   categoryColors.delivery,
            leadership: categoryColors.leadership,
        };
        return getVibrantColor(map[category] ?? categoryColors.technical, isVibrantMode);
    };

    if (!patterns || !patterns.byCategory || !Array.isArray(patterns.byCategory)) {
        return (
            <UnifiedCard variant="elevated">
                <h2 className={`text-xl font-bold mb-4 ${isDark ? 'text-slate-100' : 'text-slate-800'}`}>Evidence Patterns</h2>
                <div className={`text-center py-8 ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                    <p className="text-sm">Loading evidence patterns...</p>
                </div>
            </UnifiedCard>
        );
    }

    return (
        <UnifiedCard variant="elevated">
            <h2 className={`text-xl font-bold mb-4 ${isDark ? 'text-slate-100' : 'text-slate-800'}`}>Evidence Patterns</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {patterns.byCategory.map((cat: any, index: number) => {
                    const colour = getCategoryColour(cat.category);
                    return (
                        <div key={index} className={`p-4 rounded-lg border-l-4 ${isDark ? 'bg-slate-800/40' : 'bg-slate-50'}`} style={{ borderColor: colour }}>
                            <div className={`text-xs font-semibold mb-2 ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>{cat.category.toUpperCase()}</div>
                            <div className="flex items-center justify-between">
                                <div className="text-3xl font-bold" style={{ color: colour }}>{cat.count}</div>
                                <div className="text-2xl">{cat.trend === 'up' ? '↗' : cat.trend === 'down' ? '↘' : '→'}</div>
                            </div>
                            <div className={`text-xs mt-1 ${isDark ? 'text-slate-500' : 'text-slate-500'}`}>items</div>
                        </div>
                    );
                })}
            </div>
        </UnifiedCard>
    );
};

const TopAchievementsSection: React.FC<any> = ({ achievements, showAllAchievements, setShowAllAchievements, isDark, isVibrantMode }) => {
    if (!achievements || achievements.length === 0) return null;

    return (
        <UnifiedCard variant="elevated">
            <h2 className={`text-xl font-bold mb-4 ${isDark ? 'text-slate-100' : 'text-slate-800'}`}>Top Achievements</h2>
            <div className="space-y-3">
                {achievements.slice(0, showAllAchievements ? undefined : 5).map((achievement: any, index: number) => {
                    const categoryColor = getVibrantColor(categoryColors.technical, isVibrantMode);
                    return (
                        <div key={index} className={`p-4 rounded-lg border-2 ${isDark ? 'bg-slate-800/40' : 'bg-white/80'}`} style={{ borderColor: categoryColor }}>
                            <div className="flex items-start justify-between mb-2">
                                <div className="flex-1">
                                    <h3 className={`font-bold text-base ${isDark ? 'text-slate-100' : 'text-slate-900'}`}>{achievement.title}</h3>
                                    {achievement.description && (
                                        <p className={`text-sm mt-1 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                                            {achievement.description.length > 150 ? achievement.description.substring(0, 150) + '...' : achievement.description}
                                        </p>
                                    )}
                                </div>
                                {achievement.promotionRelevance && (
                                    <div className="ml-4 px-3 py-1 rounded-lg text-sm font-bold whitespace-nowrap" style={{ backgroundColor: isDark ? `${categoryColor}20` : `${categoryColors.technical}20`, color: categoryColor }}>
                                        {achievement.promotionRelevance} pts
                                    </div>
                                )}
                            </div>
                        </div>
                    );
                })}
            </div>

            {achievements.length > 5 && (
                <button
                    onClick={() => setShowAllAchievements(!showAllAchievements)}
                    className={`w-full mt-4 p-3 rounded-lg font-semibold text-sm transition-colors ${isDark ? 'bg-slate-800/40 hover:bg-slate-700/40 text-orange-400' : 'bg-slate-100 hover:bg-slate-200 text-orange-600'
                        }`}
                >
                    {showAllAchievements ? '▲ Show Less' : `▼ Show All ${achievements.length} Achievements`}
                </button>
            )}
        </UnifiedCard>
    );
};

export default MyProfileEnhanced;