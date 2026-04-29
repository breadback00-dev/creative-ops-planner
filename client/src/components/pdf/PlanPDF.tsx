/**
 * PlanPDF.tsx — Client-side PDF export using @react-pdf/renderer
 *
 * This entire file is lazy-loaded (React.lazy) — it only loads when the
 * user clicks "Export PDF". Keeps the main bundle lean.
 *
 * Usage (in parent):
 *   const PlanPDFButton = React.lazy(() => import('./pdf/PlanPDF'));
 *   <Suspense fallback={<Button disabled size="sm">Export PDF</Button>}>
 *     <PlanPDFButton project={project} />
 *   </Suspense>
 */

import React from 'react';
import {
  Document,
  Page,
  Text,
  View,
  StyleSheet,
  PDFDownloadLink,
} from '@react-pdf/renderer';
import type { BlobProviderParams } from '@react-pdf/renderer';
import type { ProjectWithPlan, PhaseWithTasks, Question, Risk } from '@creativeops/shared';

// ── Palette (matches the app's dark theme mapped to print-friendly colours) ──

const C = {
  bg:          '#ffffff',
  surface:     '#f7f7f8',
  border:      '#e4e4e7',
  text:        '#18181b',
  muted:       '#71717a',
  brand:       '#6d5aed',
  brandLight:  '#ede9fe',
  amber:       '#d97706',
  amberLight:  '#fef3c7',
  red:         '#dc2626',
  redLight:    '#fee2e2',
  orange:      '#ea580c',
  orangeLight: '#ffedd5',
  emerald:     '#059669',
  emeraldLight:'#d1fae5',
};

// ── Styles ────────────────────────────────────────────────────────────────────

const s = StyleSheet.create({
  page: {
    backgroundColor: C.bg,
    paddingTop:    48,
    paddingBottom: 56,
    paddingLeft:   52,
    paddingRight:  52,
    fontFamily:    'Helvetica',
    fontSize:      10,
    color:         C.text,
    lineHeight:    1.5,
  },

  // Header
  header: {
    marginBottom: 28,
    paddingBottom: 20,
    borderBottom: `1.5px solid ${C.border}`,
  },
  projectTitle: {
    fontSize:    22,
    fontFamily:  'Helvetica-Bold',
    color:       C.text,
    marginBottom: 6,
  },
  metaRow: {
    flexDirection: 'row',
    gap: 20,
    marginBottom: 14,
  },
  metaPill: {
    backgroundColor: C.surface,
    borderRadius:    4,
    paddingHorizontal: 8,
    paddingVertical:   4,
    fontSize:          9,
    color:             C.muted,
  },
  summaryText: {
    fontSize:    10,
    color:       C.muted,
    lineHeight:  1.7,
    marginTop:   4,
  },

  // Stats row
  statsRow: {
    flexDirection:  'row',
    gap:            14,
    marginBottom:   24,
  },
  statBox: {
    flex:              1,
    backgroundColor:   C.surface,
    borderRadius:      6,
    paddingHorizontal: 12,
    paddingVertical:   10,
    alignItems:        'center',
  },
  statValue: {
    fontSize:   16,
    fontFamily: 'Helvetica-Bold',
    color:      C.text,
  },
  statLabel: {
    fontSize: 8,
    color:    C.muted,
    marginTop: 2,
  },

  // Section headings
  sectionTitle: {
    fontSize:      13,
    fontFamily:    'Helvetica-Bold',
    color:         C.text,
    marginBottom:  12,
    marginTop:     24,
    paddingBottom:  6,
    borderBottom:  `1px solid ${C.border}`,
  },

  // Phase card
  phaseCard: {
    marginBottom: 14,
    border:       `1px solid ${C.border}`,
    borderRadius:  6,
    overflow:     'hidden',
  },
  phaseHeader: {
    backgroundColor:   C.brand,
    paddingHorizontal: 12,
    paddingVertical:    7,
    flexDirection:     'row',
    justifyContent:    'space-between',
    alignItems:        'center',
  },
  phaseName: {
    fontSize:   10,
    fontFamily: 'Helvetica-Bold',
    color:      '#ffffff',
  },
  phaseMeta: {
    fontSize: 8,
    color:    'rgba(255,255,255,0.7)',
  },
  phaseDesc: {
    paddingHorizontal: 12,
    paddingTop:         6,
    paddingBottom:      4,
    fontSize:           9,
    color:              C.muted,
  },

  // Task table
  taskTableHeader: {
    flexDirection:     'row',
    backgroundColor:   C.surface,
    paddingHorizontal: 12,
    paddingVertical:    5,
    borderTop:         `1px solid ${C.border}`,
    marginTop:          4,
  },
  taskTableHeaderCell: {
    fontSize:   8,
    fontFamily: 'Helvetica-Bold',
    color:      C.muted,
    textTransform: 'uppercase',
  },
  taskRow: {
    flexDirection:     'row',
    paddingHorizontal: 12,
    paddingVertical:    6,
    borderTop:         `1px solid ${C.border}`,
  },
  taskRowAlt: {
    backgroundColor: C.surface,
  },
  taskCell: {
    fontSize:   9,
    color:      C.text,
  },
  taskCellMuted: {
    fontSize: 9,
    color:    C.muted,
  },
  colTitle: { flex: 3 },
  colRole:  { flex: 2 },
  colHours: { flex: 1, textAlign: 'right' },

  // Questions
  questionItem: {
    flexDirection:  'row',
    gap:             8,
    paddingVertical: 6,
    borderBottom:   `1px solid ${C.border}`,
  },
  questionIdx: {
    fontSize:    9,
    color:       C.muted,
    width:       16,
    flexShrink:  0,
    marginTop:   1,
  },
  questionText: {
    fontSize:  9,
    color:     C.text,
    flex:      1,
    lineHeight: 1.6,
  },
  answerText: {
    fontSize:   9,
    color:      C.emerald,
    marginTop:  3,
    fontFamily: 'Helvetica-Oblique',
  },

  // Risks
  riskItem: {
    marginBottom:  8,
    border:        `1px solid ${C.border}`,
    borderRadius:   6,
    overflow:      'hidden',
  },
  riskHeader: {
    flexDirection:     'row',
    paddingHorizontal: 12,
    paddingVertical:    8,
    gap:                8,
    alignItems:        'center',
  },
  riskTitle: {
    fontSize:   10,
    fontFamily: 'Helvetica-Bold',
    flex:       1,
    color:      C.text,
  },
  severityBadge: {
    paddingHorizontal: 7,
    paddingVertical:   2,
    borderRadius:      50,
    fontSize:          8,
    fontFamily:        'Helvetica-Bold',
    textTransform:     'capitalize',
  },
  riskDesc: {
    paddingHorizontal: 12,
    paddingBottom:      6,
    fontSize:           9,
    color:              C.muted,
    lineHeight:         1.6,
  },
  riskMit: {
    paddingHorizontal: 12,
    paddingBottom:     10,
    paddingTop:         6,
    borderTop:         `1px solid ${C.border}`,
    fontSize:           9,
    color:              C.text,
    lineHeight:         1.6,
  },
  riskMitLabel: {
    fontSize:  8,
    fontFamily:'Helvetica-Bold',
    color:     C.muted,
    marginBottom: 2,
    textTransform: 'uppercase',
  },

  // Footer
  footer: {
    position:      'absolute',
    bottom:        24,
    left:          52,
    right:         52,
    flexDirection: 'row',
    justifyContent:'space-between',
    alignItems:    'center',
    paddingTop:     8,
    borderTop:     `1px solid ${C.border}`,
  },
  footerText: {
    fontSize: 8,
    color:    C.muted,
  },
});

// ── Severity colour map ───────────────────────────────────────────────────────

function severityStyle(sev: string) {
  switch (sev) {
    case 'critical': return { backgroundColor: C.redLight,    color: C.red };
    case 'high':     return { backgroundColor: C.orangeLight, color: C.orange };
    case 'medium':   return { backgroundColor: C.amberLight,  color: C.amber };
    default:         return { backgroundColor: C.surface,     color: C.muted };
  }
}

// ── Sub-components ────────────────────────────────────────────────────────────

function PhaseSection({ phase, idx }: { phase: PhaseWithTasks; idx: number }) {
  const tasks    = (phase.tasks ?? []).slice().sort((a, b) => a.order_index - b.order_index);
  const totalHrs = tasks.reduce((s, t) => s + (t.estimated_hours ?? 0), 0);

  return (
    <View style={s.phaseCard} wrap={false}>
      <View style={s.phaseHeader}>
        <Text style={s.phaseName}>{idx + 1}. {phase.name}</Text>
        <Text style={s.phaseMeta}>
          {phase.duration_days ? `${phase.duration_days}d` : ''}{phase.duration_days && totalHrs ? ' · ' : ''}{totalHrs ? `${totalHrs}h` : ''}
        </Text>
      </View>

      {phase.description && (
        <Text style={s.phaseDesc}>{phase.description}</Text>
      )}

      {tasks.length > 0 && (
        <>
          <View style={s.taskTableHeader}>
            <Text style={[s.taskTableHeaderCell, s.colTitle]}>Task</Text>
            <Text style={[s.taskTableHeaderCell, s.colRole]}>Role</Text>
            <Text style={[s.taskTableHeaderCell, s.colHours]}>Hours</Text>
          </View>
          {tasks.map((task, ti) => (
            <View key={task.id} style={[s.taskRow, ti % 2 === 1 ? s.taskRowAlt : {}]}>
              <View style={s.colTitle}>
                <Text style={s.taskCell}>{task.title}</Text>
                {task.description && (
                  <Text style={s.taskCellMuted}>{task.description}</Text>
                )}
              </View>
              <Text style={[s.taskCellMuted, s.colRole]}>{task.role ?? '—'}</Text>
              <Text style={[s.taskCellMuted, s.colHours]}>{task.estimated_hours ?? '—'}</Text>
            </View>
          ))}
        </>
      )}
    </View>
  );
}

function QuestionsSection({ questions }: { questions: Question[] }) {
  if (!questions.length) return null;
  return (
    <View>
      <Text style={s.sectionTitle}>Open Questions</Text>
      {questions.map((q, i) => (
        <View key={q.id} style={s.questionItem}>
          <Text style={s.questionIdx}>{i + 1}.</Text>
          <View style={{ flex: 1 }}>
            <Text style={s.questionText}>{q.question_text}</Text>
            {q.is_answered && q.answer_text && (
              <Text style={s.answerText}>↳ {q.answer_text}</Text>
            )}
          </View>
        </View>
      ))}
    </View>
  );
}

function RisksSection({ risks }: { risks: Risk[] }) {
  if (!risks.length) return null;
  return (
    <View>
      <Text style={s.sectionTitle}>Risk Register</Text>
      {risks.map((risk) => (
        <View key={risk.id} style={s.riskItem} wrap={false}>
          <View style={[s.riskHeader, { backgroundColor: severityStyle(risk.severity).backgroundColor + '50' }]}>
            <Text style={s.riskTitle}>{risk.title}</Text>
            <Text style={[s.severityBadge, severityStyle(risk.severity)]}>
              {risk.severity}
            </Text>
            <Text style={[
              s.severityBadge,
              { backgroundColor: C.surface, color: C.muted, marginLeft: 4 },
            ]}>
              {risk.status}
            </Text>
          </View>
          {risk.description && (
            <Text style={s.riskDesc}>{risk.description}</Text>
          )}
          {risk.mitigation && (
            <View style={s.riskMit}>
              <Text style={s.riskMitLabel}>Mitigation</Text>
              <Text>{risk.mitigation}</Text>
            </View>
          )}
        </View>
      ))}
    </View>
  );
}

// ── Document ─────────────────────────────────────────────────────────────────

interface PlanDocumentProps {
  project: ProjectWithPlan;
}

function PlanDocument({ project }: PlanDocumentProps) {
  const plan      = project.current_plan;
  const phases    = (plan?.phases ?? []).slice().sort((a, b) => a.order_index - b.order_index);
  const questions = project.questions ?? [];
  const risks     = project.risks ?? [];
  const totalHours = phases.flatMap((p) => p.tasks ?? []).reduce((s, t) => s + (t.estimated_hours ?? 0), 0);
  const totalTasks = phases.flatMap((p) => p.tasks ?? []).length;
  const generatedDate = new Date().toLocaleDateString('en-GB', {
    day: '2-digit', month: 'short', year: 'numeric',
  });

  return (
    <Document
      title={project.title}
      author="CreativeOps"
      subject="Project Plan"
      creator="CreativeOps"
    >
      <Page size="A4" style={s.page}>
        {/* ── Header ── */}
        <View style={s.header}>
          <Text style={s.projectTitle}>{project.title}</Text>
          <View style={s.metaRow}>
            {project.deadline && (
              <Text style={s.metaPill}>Deadline: {project.deadline}</Text>
            )}
            {project.budget && (
              <Text style={s.metaPill}>Budget: £{project.budget.toLocaleString()}</Text>
            )}
            {project.team_size && (
              <Text style={s.metaPill}>Team: {project.team_size}</Text>
            )}
            {project.deliverable_type && (
              <Text style={s.metaPill}>{project.deliverable_type.replace(/_/g, ' ')}</Text>
            )}
          </View>
          {plan?.summary && (
            <Text style={s.summaryText}>{plan.summary}</Text>
          )}
        </View>

        {/* ── Stats ── */}
        <View style={s.statsRow}>
          <View style={s.statBox}>
            <Text style={s.statValue}>{phases.length}</Text>
            <Text style={s.statLabel}>Phases</Text>
          </View>
          <View style={s.statBox}>
            <Text style={s.statValue}>{totalTasks}</Text>
            <Text style={s.statLabel}>Tasks</Text>
          </View>
          <View style={s.statBox}>
            <Text style={s.statValue}>{totalHours}</Text>
            <Text style={s.statLabel}>Hours</Text>
          </View>
          <View style={s.statBox}>
            <Text style={[s.statValue, { color: C.amber }]}>{questions.length}</Text>
            <Text style={s.statLabel}>Questions</Text>
          </View>
          <View style={s.statBox}>
            <Text style={[s.statValue, { color: C.red }]}>{risks.length}</Text>
            <Text style={s.statLabel}>Risks</Text>
          </View>
        </View>

        {/* ── Phases ── */}
        {phases.length > 0 && (
          <>
            <Text style={s.sectionTitle}>Project Phases</Text>
            {phases.map((phase, i) => (
              <PhaseSection key={phase.id} phase={phase} idx={i} />
            ))}
          </>
        )}

        {/* ── Questions ── */}
        <QuestionsSection questions={questions} />

        {/* ── Risks ── */}
        <RisksSection risks={risks} />

        {/* ── Footer ── */}
        <View style={s.footer} fixed>
          <Text style={s.footerText}>
            {project.title} · Generated by CreativeOps · {generatedDate}
          </Text>
          <Text
            style={s.footerText}
            render={({ pageNumber, totalPages }) => `${pageNumber} / ${totalPages}`}
            fixed
          />
        </View>
      </Page>
    </Document>
  );
}

// ── Download button (default export, lazy-loaded by parent) ──────────────────

interface Props {
  project: ProjectWithPlan;
}

export default function PlanPDFButton({ project }: Props) {
  const fileName = `${project.title.toLowerCase().replace(/\s+/g, '-')}-plan.pdf`;

  return (
    <PDFDownloadLink
      document={<PlanDocument project={project} />}
      fileName={fileName}
    >
      {(({ loading }: BlobProviderParams) => (
        <button
          disabled={loading}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-surface-2 border border-surface-3 text-zinc-400 hover:text-white hover:border-surface-4 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
              d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
          {loading ? 'Preparing…' : 'Export PDF'}
        </button>
      )) as unknown as React.ReactNode}
    </PDFDownloadLink>
  );
}
