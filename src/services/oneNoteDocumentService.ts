// src/services/oneNoteDocumentService.ts - v2.0.7 SQLITE VERSION
// OneNote document persistence using SQLite

import Database from '@tauri-apps/plugin-sql';
import { OneNoteDocument } from '../types';

let db: Database | null = null;

const setOneNoteDatabase = (database: Database) => {
  db = database;
};

const generateId = (): string => {
  return `onenote_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
};

// Convert markdown to HTML with better OneNote compatibility
const markdownToHtml = (markdown: string): string => {
  let html = markdown
    // Headers
    .replace(/^### (.+)$/gim, '<h3 style="color: #1a1a1a; font-size: 1.25rem; font-weight: 600; margin: 1.5rem 0 0.75rem 0;">$1</h3>')
    .replace(/^## (.+)$/gim, '<h2 style="color: #1a1a1a; font-size: 1.5rem; font-weight: 700; margin: 2rem 0 1rem 0; border-bottom: 2px solid #e5e7eb; padding-bottom: 0.5rem;">$1</h2>')
    .replace(/^# (.+)$/gim, '<h1 style="color: #1a1a1a; font-size: 2rem; font-weight: 700; margin: 0 0 1.5rem 0;">$1</h1>')
    // Bold and italic
    .replace(/\*\*(.+?)\*\*/g, '<strong style="color: #1a1a1a; font-weight: 600;">$1</strong>')
    .replace(/\*(.+?)\*/g, '<em style="color: #4b5563;">$1</em>')
    // Links
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" style="color: #3b82f6; text-decoration: underline;">$1</a>')
    // Lists
    .replace(/^- (.+)$/gim, '<li style="color: #374151; margin: 0.25rem 0; line-height: 1.6;">$1</li>')
    // Checkboxes
    .replace(/- \[ \] (.+)/g, '<div style="margin: 0.5rem 0;"><input type="checkbox" disabled style="margin-right: 0.5rem;"><span style="color: #374151;">$1</span></div>')
    .replace(/- \[x\] (.+)/g, '<div style="margin: 0.5rem 0;"><input type="checkbox" checked disabled style="margin-right: 0.5rem;"><span style="color: #374151;">$1</span></div>')
    // Line breaks
    .replace(/\n\n/g, '</p><p style="color: #374151; line-height: 1.75; margin: 0.75rem 0;">')
    .replace(/\n/g, '<br>');

  // Wrap in styled container
  return `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; font-size: 14px; line-height: 1.6; color: #1f2937; max-width: 100%;">
      <style>
        h1, h2, h3 { color: #1a1a1a !important; }
        p, li, span { color: #374151 !important; }
        strong { color: #1a1a1a !important; font-weight: 600; }
        a { color: #3b82f6 !important; }
      </style>
      ${html}
    </div>
  `;
};

// Convert DB row to OneNoteDocument
const rowToDocument = (row: any): OneNoteDocument => ({
  id: row.id,
  person: row.person,
  meetingDate: row.meeting_date,
  meetingNumber: row.meeting_number,
  meetingType: row.meeting_type,
  markdownContent: row.markdown_content,
  htmlContent: row.html_content,
  generatedAt: new Date(row.generated_at),
  promptUsed: row.prompt_used || '',
  aiModel: row.ai_model || 'Claude',
  evidenceCreated: row.evidence_created || 0,
  scoresUpdated: row.scores_updated ? JSON.parse(row.scores_updated) : [],
  actionsCreated: row.actions_created || 0,
  isCurrent: row.is_current === 1,
  version: row.version || 1
});

export const oneNoteDocumentService = {
  getAll: async (): Promise<OneNoteDocument[]> => {
    if (!db) throw new Error('OneNote database not initialized');
    const rows = await db.select<any[]>('SELECT * FROM onenote_documents ORDER BY generated_at DESC');
    return rows.map(rowToDocument);
  },

  save: async (doc: Omit<OneNoteDocument, 'id' | 'version' | 'isCurrent' | 'htmlContent'>): Promise<OneNoteDocument> => {
    if (!db) throw new Error('OneNote database not initialized');

    // ✅ FIX: Delete duplicate docs for the same person + meeting_date before inserting.
    // Previously, re-generating the same meeting accumulated duplicate rows (Brendan had 4
    // docs for the same date). Now we delete same-date duplicates and keep only the new one.
    await db.execute(
      'DELETE FROM onenote_documents WHERE person = ? AND meeting_date = ?',
      [doc.person, doc.meetingDate]
    );

    // Mark all remaining previous docs for this person as not current
    await db.execute(
      'UPDATE onenote_documents SET is_current = 0 WHERE person = ?',
      [doc.person]
    );

    // Get version number (after dedup delete, count remaining for this person)
    const versionRows = await db.select<any[]>(
      'SELECT COUNT(*) as count FROM onenote_documents WHERE person = ?',
      [doc.person]
    );
    const version = (versionRows[0]?.count || 0) + 1;

    const newDoc: OneNoteDocument = {
      ...doc,
      id: generateId(),
      isCurrent: true,
      version,
      htmlContent: markdownToHtml(doc.markdownContent)
    };

    await db.execute(
      `INSERT INTO onenote_documents (
        id, person, meeting_date, meeting_number, meeting_type,
        markdown_content, html_content, generated_at, prompt_used, ai_model,
        evidence_created, scores_updated, actions_created, is_current, version
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        newDoc.id,
        newDoc.person,
        newDoc.meetingDate,
        newDoc.meetingNumber,
        newDoc.meetingType,
        newDoc.markdownContent,
        newDoc.htmlContent,
        newDoc.generatedAt.toISOString(),
        newDoc.promptUsed,
        newDoc.aiModel,
        newDoc.evidenceCreated,
        JSON.stringify(newDoc.scoresUpdated),
        newDoc.actionsCreated,
        newDoc.isCurrent ? 1 : 0,
        newDoc.version
      ]
    );

    // Dispatch event for UI updates
    window.dispatchEvent(new CustomEvent('onenote-updated'));

    return newDoc;
  },

  getCurrent: async (personName: string): Promise<OneNoteDocument | undefined> => {
    if (!db) throw new Error('OneNote database not initialized');
    const rows = await db.select<any[]>(
      'SELECT * FROM onenote_documents WHERE person = ? AND is_current = 1',
      [personName]
    );
    return rows.length > 0 ? rowToDocument(rows[0]) : undefined;
  },

  getHistory: async (personName: string): Promise<OneNoteDocument[]> => {
    if (!db) throw new Error('OneNote database not initialized');
    const rows = await db.select<any[]>(
      'SELECT * FROM onenote_documents WHERE person = ? ORDER BY meeting_date DESC',
      [personName]
    );
    return rows.map(rowToDocument);
  },

  getAllCurrent: async (): Promise<OneNoteDocument[]> => {
    if (!db) throw new Error('OneNote database not initialized');
    const rows = await db.select<any[]>(
      'SELECT * FROM onenote_documents WHERE is_current = 1 ORDER BY generated_at DESC'
    );
    return rows.map(rowToDocument);
  },

  getById: async (id: string): Promise<OneNoteDocument | undefined> => {
    if (!db) throw new Error('OneNote database not initialized');
    const rows = await db.select<any[]>('SELECT * FROM onenote_documents WHERE id = ?', [id]);
    return rows.length > 0 ? rowToDocument(rows[0]) : undefined;
  },

  delete: async (id: string): Promise<boolean> => {
    if (!db) throw new Error('OneNote database not initialized');
    await db.execute('DELETE FROM onenote_documents WHERE id = ?', [id]);
    return true;
  },

  formatForMobile: (markdown: string): string => {
    return markdown
      .replace(/```json\n[\s\S]*?```/g, '')
      .replace(/---\n\n/g, '')
      .replace(/\*\*Generated by Compass AI\*\*/g, '')
      .trim();
  },

  getStats: async () => {
    if (!db) throw new Error('OneNote database not initialized');
    
    const totalRows = await db.select<any[]>('SELECT COUNT(*) as count FROM onenote_documents');
    const currentRows = await db.select<any[]>('SELECT COUNT(*) as count FROM onenote_documents WHERE is_current = 1');
    const peopleRows = await db.select<any[]>('SELECT COUNT(DISTINCT person) as count FROM onenote_documents');
    
    const typeRows = await db.select<any[]>(`
      SELECT meeting_type, COUNT(*) as count 
      FROM onenote_documents 
      GROUP BY meeting_type
    `);
    
    const byMeetingType: any = {
      'direct-report': 0,
      'manager': 0,
      'peer': 0,
      'stakeholder': 0
    };
    
    typeRows.forEach((row: any) => {
      byMeetingType[row.meeting_type] = row.count;
    });

    const evidenceRows = await db.select<any[]>('SELECT SUM(evidence_created) as total FROM onenote_documents');
    const actionsRows = await db.select<any[]>('SELECT SUM(actions_created) as total FROM onenote_documents');

    return {
      total: totalRows[0]?.count || 0,
      current: currentRows[0]?.count || 0,
      people: peopleRows[0]?.count || 0,
      byMeetingType,
      totalEvidence: evidenceRows[0]?.total || 0,
      totalActions: actionsRows[0]?.total || 0
    };
  }
};

export { setOneNoteDatabase };
