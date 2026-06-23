import { getServerSession } from 'next-auth'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { Bug, Clock, FileCode2, Plus } from 'lucide-react'
import { authOptions } from '@/lib/auth'
import prisma from '@/lib/db'
import Navbar from '@/components/Navbar'
import EmptyState from '@/components/EmptyState'
import QualityScore from '@/components/QualityScore'

export default async function HistoryPage() {
  const session = await getServerSession(authOptions)
  if (!session?.user) redirect('/login')

  const role = session.user.role
  let whereClause: any = { userId: session.user.id }

  if (role === 'ADMIN') {
    whereClause = {}
  }

  if (role === 'TEACHER') {
    const classes = await prisma.class.findMany({
      where: { teacherId: session.user.id },
      include: { members: true },
    })
    const studentIds = Array.from(new Set(classes.flatMap((cls) => cls.members.map((member) => member.userId))))
    whereClause = { userId: { in: studentIds } }
  }

  const submissions = await prisma.submission.findMany({
    where: whereClause,
    include: { language: true, user: true, bugReport: true },
    orderBy: { createdAt: 'desc' },
    take: 50,
  })

  return (
    <div className="min-h-screen bg-[#0a0d14]">
      <Navbar />
      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
        <div className="flex items-center justify-between mb-6 gap-4">
          <div>
            <h1 className="text-2xl font-bold text-white">Submission History</h1>
            <p className="text-slate-400 text-sm mt-0.5">
              {submissions.length} submission{submissions.length !== 1 ? 's' : ''} total
            </p>
          </div>
          {role === 'STUDENT' && (
            <Link href="/submit" className="btn-primary flex items-center gap-2 text-sm whitespace-nowrap">
              <Plus size={15} /> New Analysis
            </Link>
          )}
        </div>

        {submissions.length === 0 ? (
          <EmptyState
            icon={FileCode2}
            title="No submissions yet"
            description="Submit your first code snippet to start tracking quality progress."
            action={role === 'STUDENT' ? { label: 'Analyze Code', href: '/submit' } : undefined}
          />
        ) : (
          <div className="card divide-y divide-white/[0.04]">
            {submissions.map((submission) => (
              <div key={submission.id} className="flex items-center gap-4 px-5 py-4 hover:bg-white/[0.02] transition-colors">
                <div className="w-10 h-10 rounded-xl bg-brand-600/10 flex items-center justify-center shrink-0">
                  <FileCode2 size={16} className="text-brand-400" />
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm font-semibold text-white">{submission.title}</span>
                    {role !== 'STUDENT' && <span className="text-xs text-slate-500">by {submission.user.name}</span>}
                  </div>
                  <div className="flex items-center gap-3 mt-1 flex-wrap">
                    <span className="text-xs code-font text-slate-500 bg-white/[0.04] px-1.5 py-0.5 rounded">{submission.language.name}</span>
                    <span className="text-xs text-slate-600 flex items-center gap-1">
                      <Clock size={11} />
                      {new Date(submission.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                    </span>
                    {submission.bugReport && (
                      <span className="text-xs text-slate-600 flex items-center gap-1">
                        <Bug size={11} /> {submission.bugReport.totalBugs} issue{submission.bugReport.totalBugs !== 1 ? 's' : ''}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  {submission.qualityScore != null && <QualityScore score={submission.qualityScore} size="sm" />}
                  <span
                    className={`text-xs px-2 py-0.5 rounded font-medium ${
                      submission.status === 'DONE'
                        ? 'bg-emerald-500/15 text-emerald-400'
                        : submission.status === 'FAILED'
                          ? 'bg-red-500/15 text-red-400'
                          : 'bg-yellow-500/15 text-yellow-400'
                    }`}
                  >
                    {submission.status}
                  </span>
                  {submission.bugReport && (
                    <Link href={`/reports/${submission.bugReport.id}`} className="btn-secondary text-xs py-1 px-3">
                      View
                    </Link>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  )
}
