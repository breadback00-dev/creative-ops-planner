import { useState } from 'react';
import type { Question } from '@creativeops/shared';
import { useQuestions, useUpdateQuestion } from '../../api/questions';
import { Spinner } from '../ui/Spinner';
import { cn } from '../../lib/utils';

interface Props {
  projectId: string;
}

interface ExpandedState {
  [questionId: string]: string; // answer_text being edited
}

export function QuestionsList({ projectId }: Props) {
  const { data: questions, isLoading } = useQuestions(projectId);
  const updateQuestion = useUpdateQuestion(projectId);

  // Track which questions have their answer textarea open
  const [expanded, setExpanded] = useState<ExpandedState>({});

  if (isLoading) {
    return (
      <div className="flex justify-center py-20">
        <Spinner size="lg" />
      </div>
    );
  }

  if (!questions || questions.length === 0) {
    return (
      <div className="text-center py-20">
        <p className="text-zinc-500 text-sm">No questions yet — generate a plan first.</p>
      </div>
    );
  }

  const sorted = [...questions].sort((a, b) => a.order_index - b.order_index);
  const answeredCount = sorted.filter((q) => q.is_answered).length;

  function handleCheckboxChange(question: Question) {
    const nowAnswered = !question.is_answered;

    if (nowAnswered) {
      // Open the answer textarea
      setExpanded((prev) => ({
        ...prev,
        [question.id]: question.answer_text ?? '',
      }));
      // Optimistically mark answered so the row style updates immediately
      updateQuestion.mutate({
        id: question.id,
        payload: { is_answered: true, answer_text: question.answer_text ?? '' },
      });
    } else {
      // Uncheck: close textarea, mark unanswered
      setExpanded((prev) => {
        const next = { ...prev };
        delete next[question.id];
        return next;
      });
      updateQuestion.mutate({
        id: question.id,
        payload: { is_answered: false, answer_text: question.answer_text ?? '' },
      });
    }
  }

  function handleAnswerChange(questionId: string, value: string) {
    setExpanded((prev) => ({ ...prev, [questionId]: value }));
  }

  function handleSave(question: Question) {
    const answerText = expanded[question.id] ?? '';
    updateQuestion.mutate(
      { id: question.id, payload: { is_answered: true, answer_text: answerText } },
      {
        onSuccess: () => {
          setExpanded((prev) => {
            const next = { ...prev };
            delete next[question.id];
            return next;
          });
        },
      },
    );
  }

  return (
    <div>
      {/* Count header */}
      <div className="mb-4 flex items-center gap-2">
        <span className="text-sm text-zinc-400">
          {sorted.length} {sorted.length === 1 ? 'question' : 'questions'}
        </span>
        <span className="text-zinc-600">·</span>
        <span className="text-sm text-emerald-400">{answeredCount} answered</span>
      </div>

      <div className="space-y-2">
        {sorted.map((question) => {
          const isExpanded = question.id in expanded;
          const answered = question.is_answered;

          return (
            <div
              key={question.id}
              className="bg-[#0f0f17] border border-[#18181f] rounded-xl p-4"
            >
              <div className="flex items-start gap-3">
                {/* Checkbox */}
                <button
                  onClick={() => handleCheckboxChange(question)}
                  className={cn(
                    'flex-shrink-0 mt-0.5 w-4 h-4 rounded border transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500',
                    answered
                      ? 'bg-emerald-500 border-emerald-500'
                      : 'bg-transparent border-zinc-600 hover:border-zinc-400',
                  )}
                  aria-label={answered ? 'Mark unanswered' : 'Mark answered'}
                >
                  {answered && (
                    <svg viewBox="0 0 12 10" fill="none" className="w-full h-full p-0.5">
                      <path
                        d="M1 5l3.5 3.5L11 1"
                        stroke="white"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  )}
                </button>

                <div className="flex-1 min-w-0">
                  {/* Question text */}
                  <p
                    className={cn(
                      'text-sm leading-relaxed',
                      answered ? 'text-zinc-500 line-through' : 'text-white',
                    )}
                  >
                    {question.question_text}
                  </p>

                  {/* Existing answer (when not editing) */}
                  {answered && question.answer_text && !isExpanded && (
                    <p className="mt-1.5 text-xs text-zinc-500 italic">{question.answer_text}</p>
                  )}

                  {/* Inline answer textarea */}
                  {isExpanded && (
                    <div className="mt-2.5 space-y-2">
                      <textarea
                        autoFocus
                        value={expanded[question.id]}
                        onChange={(e) => handleAnswerChange(question.id, e.target.value)}
                        placeholder="Type your answer…"
                        rows={3}
                        className={cn(
                          'w-full text-sm text-white placeholder-zinc-600',
                          'bg-surface-2 border border-[#18181f] rounded-lg px-3 py-2',
                          'resize-none focus:outline-none focus:border-brand-500/50',
                        )}
                      />
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => handleSave(question)}
                          disabled={updateQuestion.isPending}
                          className={cn(
                            'px-3 py-1.5 text-xs font-medium rounded-md transition-colors',
                            'bg-brand-600 hover:bg-brand-500 text-white',
                            'disabled:opacity-50 disabled:cursor-not-allowed',
                          )}
                        >
                          {updateQuestion.isPending ? 'Saving…' : 'Save'}
                        </button>
                        <button
                          onClick={() =>
                            setExpanded((prev) => {
                              const next = { ...prev };
                              delete next[question.id];
                              return next;
                            })
                          }
                          className="px-3 py-1.5 text-xs font-medium rounded-md text-zinc-400 hover:text-white transition-colors"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
