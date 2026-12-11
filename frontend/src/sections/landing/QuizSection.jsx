import { useState } from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2, RotateCcw } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Reveal } from '../../components/ui/Reveal';
import { CAREER_TRACKS, QUIZ_QUESTIONS } from '../../data/landingContent';
import { useAuth } from '../../features/auth/AuthContext';
import { apiRequest } from '../../services/api';

export function QuizSection({ onOpenSamplePassport }) {
  const { user } = useAuth();
  const [stepIndex, setStepIndex] = useState(0);
  const [answers, setAnswers] = useState(() =>
    new Array(QUIZ_QUESTIONS.length).fill(null)
  );
  const [resultTrackKey, setResultTrackKey] = useState(null);
  const [savedNotice, setSavedNotice] = useState('');

  const currentQuestion = QUIZ_QUESTIONS[stepIndex];
  const selectedOption = answers[stepIndex];
  const progressPercent = Math.round(
    ((stepIndex + 1) / QUIZ_QUESTIONS.length) * 100
  );

  function handleSelect(track) {
    setAnswers((prev) => {
      const next = [...prev];
      next[stepIndex] = track;
      return next;
    });
  }

  async function handleNext() {
    if (!selectedOption) return;
    if (stepIndex < QUIZ_QUESTIONS.length - 1) {
      setStepIndex((prev) => prev + 1);
      return;
    }

    const counts = { tech: 0, biz: 0, ops: 0, creative: 0 };
    for (const ans of answers) {
      if (ans) counts[ans] += 1;
    }
    const topKey = Object.keys(counts).reduce((a, b) =>
      counts[a] >= counts[b] ? a : b
    );
    setResultTrackKey(topKey);
    setSavedNotice('');

    const trackInfo = CAREER_TRACKS[topKey];
    try {
      const res = await apiRequest('/quiz-results', {
        method: 'POST',
        body: JSON.stringify({
          answers,
          topTrack: trackInfo.title,
          summary: trackInfo.desc,
        }),
      });
      if (res?.savedToProfile) {
        setSavedNotice('Đã lưu kết quả định hướng vào Skill Passport của bạn.');
      }
    } catch {
      // Quiz result still displays even if network save fails
    }
  }

  function handleReset() {
    setStepIndex(0);
    setAnswers(new Array(QUIZ_QUESTIONS.length).fill(null));
    setResultTrackKey(null);
    setSavedNotice('');
  }

  const result = resultTrackKey ? CAREER_TRACKS[resultTrackKey] : null;

  return (
    <section
      id="dinh-huong"
      className="py-16 lg:py-24 bg-white border-b border-slate-200"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <Reveal>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            <div className="lg:col-span-5 space-y-4">
              <h2 className="font-display font-extrabold text-2xl sm:text-3xl text-brand-text tracking-tight">
                Trắc nghiệm định hướng nghề nghiệp 5 câu
              </h2>
              <p className="text-base text-slate-600 leading-relaxed">
                Chọn phương án gần nhất với cách bạn làm việc nhóm và học kỹ
                năng mới để nhận gợi ý vị trí thực tập phù hợp.
              </p>
              <p className="text-xs text-slate-500 border-l-2 border-slate-300 pl-3 leading-relaxed">
                Kết quả mang tính tham khảo ban đầu.{' '}
                {user?.role === 'STUDENT'
                  ? 'Bạn đang đăng nhập với vai trò Sinh viên, kết quả sẽ được lưu tự động vào Skill Passport.'
                  : 'Nếu đăng nhập bằng tài khoản Sinh viên, kết quả sẽ được lưu vào hồ sơ cá nhân.'}
              </p>
            </div>

            <div className="lg:col-span-7">
              <div className="rounded-2xl border border-slate-200 bg-background p-6 sm:p-8">
                {!result ? (
                  <div>
                    <div className="flex items-center justify-between text-xs font-semibold mb-2.5">
                      <span className="text-primary">
                        Câu {stepIndex + 1} / {QUIZ_QUESTIONS.length}
                      </span>
                      <span className="text-slate-500">{progressPercent}%</span>
                    </div>
                    <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden mb-6">
                      <div
                        className="h-full bg-primary rounded-full transition-all duration-300"
                        style={{ width: `${progressPercent}%` }}
                      />
                    </div>

                    <h3 className="font-display font-bold text-lg sm:text-xl text-brand-text mb-5 leading-snug">
                      {currentQuestion.q}
                    </h3>

                    <div className="space-y-2.5">
                      {currentQuestion.options.map((opt) => {
                        const active = selectedOption === opt.track;
                        return (
                          <button
                            key={opt.label}
                            type="button"
                            onClick={() => handleSelect(opt.track)}
                            className={`w-full text-left p-4 rounded-xl border transition flex items-start gap-3.5 ${
                              active
                                ? 'border-primary bg-white ring-1 ring-primary'
                                : 'border-slate-200 bg-white hover:border-slate-300'
                            }`}
                          >
                            <span
                              className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold shrink-0 ${
                                active
                                  ? 'bg-primary text-white'
                                  : 'bg-slate-100 text-slate-600'
                              }`}
                            >
                              {opt.label}
                            </span>
                            <span className="text-sm font-medium text-brand-text pt-0.5">
                              {opt.text}
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    <div className="mt-6 pt-5 border-t border-slate-200 flex items-center justify-between gap-3">
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={stepIndex === 0}
                        onClick={() => setStepIndex((prev) => prev - 1)}
                      >
                        <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                        Quay lại
                      </Button>
                      <Button
                        size="sm"
                        disabled={!selectedOption}
                        onClick={handleNext}
                      >
                        <span>
                          {stepIndex === QUIZ_QUESTIONS.length - 1
                            ? 'Xem kết quả'
                            : 'Câu tiếp theo'}
                        </span>
                        <ArrowRight className="w-4 h-4" aria-hidden="true" />
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-accent-700 bg-accent-50 px-3 py-1 rounded-full border border-accent/20">
                        <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                        Hoàn thành 5/5 câu hỏi
                      </span>
                      <button
                        type="button"
                        onClick={handleReset}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline"
                      >
                        <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                        Làm lại bài test
                      </button>
                    </div>

                    <div className="rounded-xl bg-white border border-slate-200 p-5 space-y-2">
                      <p className="text-xs font-semibold text-secondary">
                        Nhóm định hướng phù hợp nhất
                      </p>
                      <h3 className="font-display font-extrabold text-xl text-brand-text">
                        {result.title}
                      </h3>
                      <p className="text-sm text-slate-600 leading-relaxed">
                        {result.desc}
                      </p>
                      {savedNotice && (
                        <p className="text-xs font-semibold text-accent-700 pt-1">
                          {savedNotice}
                        </p>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="rounded-xl bg-white border border-slate-200 p-4">
                        <p className="text-xs font-bold text-brand-text mb-2">
                          Vị trí thực tập gợi ý
                        </p>
                        <ul className="space-y-1.5 text-sm text-slate-600">
                          {result.roles.map((role) => (
                            <li key={role}>• {role}</li>
                          ))}
                        </ul>
                      </div>
                      <div className="rounded-xl bg-white border border-slate-200 p-4">
                        <p className="text-xs font-bold text-brand-text mb-2">
                          Kỹ năng nên tích lũy
                        </p>
                        <ul className="space-y-1.5 text-sm text-slate-600">
                          {result.skills.map((skill) => (
                            <li key={skill}>• {skill}</li>
                          ))}
                        </ul>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-3">
                      <Button size="sm" onClick={onOpenSamplePassport}>
                        Xem Skill Passport mẫu
                      </Button>
                      <Button variant="outline" size="sm" onClick={handleReset}>
                        Thử lại
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
