import React from 'react';
import { Link } from 'react-router-dom';
import { Sparkles, History, Droplets, ShieldCheck, CheckCircle2, Clock } from 'lucide-react';
import { PublicHeader } from '../components/layout/PublicHeader';
import { Button, Card } from '../components/common/UI';
import { StatusBadge } from '../components/common/StatusBadge';
import { ProgressRing } from '../components/common/ProgressRing';

export function HomePage() {
  return (
    <div className="flex min-h-screen flex-col bg-[#F4F6F9]">
      <PublicHeader />

      {/* Hero Section (Wireframe 1) */}
      <section className="mx-auto w-full max-w-6xl px-4 pt-12 pb-12 sm:px-6 lg:pt-16 lg:pb-16">
        <div className="grid items-center gap-10 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <h1 className="text-3xl leading-tight font-bold tracking-tight text-[#1B365D] sm:text-4xl lg:text-[42px]">
              Never miss a dose again.
              <span className="mt-1.5 block text-[#0F888D]">
                Reminders that learn your routine.
              </span>
            </h1>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-[#5C6675]">
              Add your medicines, get reminders at the right time, and track your medication
              history, water intake and adherence in one place.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/register" className="w-full sm:w-auto">
                <Button variant="primary" size="lg" className="w-full sm:min-w-[164px]">
                  Get Started
                </Button>
              </Link>
              <Link to="/login" className="w-full sm:w-auto">
                <Button variant="secondary" size="lg" className="w-full sm:min-w-[144px]">
                  Log In
                </Button>
              </Link>
            </div>
          </div>

          {/* App Preview Illustration Card */}
          <div className="lg:col-span-6">
            <div className="rounded-2xl border border-[#DCE3EB] bg-white p-5 shadow-[0_8px_24px_rgba(27,54,93,0.08)] sm:p-6">
              <div className="mb-4 flex items-center justify-between border-b border-[#DCE3EB] pb-3">
                <div>
                  <p className="text-xs font-medium text-[#5C6675]">Preview workspace</p>
                  <p className="text-sm font-bold text-[#1B365D]">Today&apos;s Adherence Plan</p>
                </div>
                <StatusBadge status="Active" label="AI adaptive" />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="flex items-center gap-4 rounded-xl bg-[#F4F6F9] p-4">
                  <ProgressRing value={86} size={76} strokeWidth={8} />
                  <div>
                    <p className="text-xs font-semibold text-[#5C6675]">Adherence</p>
                    <p className="text-sm font-bold text-[#1B365D]">7-day rate</p>
                    <p className="text-xs text-[#2E9E5B]">On track</p>
                  </div>
                </div>
                <div className="flex flex-col justify-between rounded-xl border border-[#DCE3EB] p-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#5C6675]">Next dose</span>
                    <Clock className="h-4 w-4 text-[#0F888D]" />
                  </div>
                  <p className="mt-1 text-sm font-bold text-[#1B365D]">Metformin 500 mg</p>
                  <div className="mt-2 flex items-center justify-between">
                    <span className="text-xs text-[#5C6675]">8:00 PM</span>
                    <StatusBadge status="High" label="Early nudge" />
                  </div>
                </div>
              </div>

              <div className="mt-4 flex flex-col gap-2">
                {[
                  { time: '8:00 AM', med: 'Vitamin D', dose: '1 tablet', status: 'Taken' },
                  { time: '2:00 PM', med: 'Amlodipine', dose: '5 mg', status: 'Taken' },
                  { time: '8:00 PM', med: 'Metformin', dose: '500 mg', status: 'Upcoming' },
                ].map((row) => (
                  <div
                    key={row.med}
                    className="flex items-center justify-between rounded-lg border border-[#ECEFF3] px-3.5 py-2.5 text-sm"
                  >
                    <div className="flex items-center gap-3">
                      <CheckCircle2
                        className={`h-4 w-4 ${
                          row.status === 'Taken' ? 'text-[#2E9E5B]' : 'text-[#CBD5E1]'
                        }`}
                      />
                      <span className="w-16 text-xs font-semibold text-[#5C6675]">{row.time}</span>
                      <span className="font-medium text-[#1B365D]">{row.med}</span>
                      <span className="hidden text-xs text-[#5C6675] sm:inline">{row.dose}</span>
                    </div>
                    <StatusBadge status={row.status} />
                  </div>
                ))}
              </div>
              <p className="mt-3 text-right text-[11px] text-[#8A94A6]">
                Illustrative preview — sign in to view live data from the API.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Feature Cards (Wireframe 1) */}
      <section id="features" className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6">
        <div className="grid gap-5 md:grid-cols-3">
          <Card className="p-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-base font-bold text-[#1B365D]">Smart reminders</h2>
                <p className="mt-2 text-sm leading-relaxed text-[#5C6675]">
                  AI estimates when a dose may be missed and reminds you earlier with gentle
                  follow-ups.
                </p>
              </div>
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#E6F4F4] text-[#0F888D]">
                <Sparkles className="h-5 w-5" />
              </span>
            </div>
          </Card>

          <Card className="p-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-base font-bold text-[#1B365D]">Dose history</h2>
                <p className="mt-2 text-sm leading-relaxed text-[#5C6675]">
                  See what you took, skipped or missed, with date range, medicine and status
                  filters.
                </p>
              </div>
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#E6F4F4] text-[#0F888D]">
                <History className="h-5 w-5" />
              </span>
            </div>
          </Card>

          <Card className="p-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-base font-bold text-[#1B365D]">Water tracker</h2>
                <p className="mt-2 text-sm leading-relaxed text-[#5C6675]">
                  A suggested daily hydration goal based on your profile and gentle reminders
                  throughout the day.
                </p>
              </div>
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#E6F4F4] text-[#0F888D]">
                <Droplets className="h-5 w-5" />
              </span>
            </div>
          </Card>
        </div>
      </section>

      {/* About Section */}
      <section id="about" className="mx-auto w-full max-w-6xl px-4 pt-4 pb-14 sm:px-6">
        <Card className="flex flex-col gap-6 p-6 md:flex-row md:items-center md:justify-between md:p-8">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold tracking-wider text-[#0F888D] uppercase">
              About MediRemind • CSE4104-7F-T04
            </p>
            <h2 className="mt-1.5 text-xl font-bold text-[#1B365D]">
              Designed for reliable, behavior-adaptive medication adherence
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#5C6675]">
              Instead of repetitive alarms that users silence, MediRemind tracks your medication
              schedule and dose logs securely using JWT authentication and REST APIs. Built by
              Team CSE4104-7F-T04 with optional caregiver escalation alerts for repeated missed
              doses.
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-3 rounded-xl bg-[#F4F6F9] px-5 py-4">
            <ShieldCheck className="h-7 w-7 text-[#0F888D]" />
            <div>
              <p className="text-sm font-bold text-[#1B365D]">Privacy-first</p>
              <p className="text-xs text-[#5C6675]">Each user sees only their own records</p>
            </div>
          </div>
        </Card>
      </section>

      {/* Medical Disclaimer Footer (Wireframe 1 #5) */}
      <footer className="mt-auto border-t border-[#DCE3EB] bg-white px-4 py-6 text-center">
        <p className="text-sm italic text-[#5C6675]">
          This app supports medication adherence and does not replace professional medical advice.
        </p>
        <p className="mt-1.5 text-xs text-[#8A94A6]">
          AI Based Medicine Reminder System • Team CSE4104-7F-T04 (Section 7F)
        </p>
      </footer>
    </div>
  );
}
