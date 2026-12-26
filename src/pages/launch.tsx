import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Button, Card, List, Page, Table } from '../components/ui'

const URL_ = 'https://ztl-project.netlify.app'
const POSTS: [string, string][] = [
  ['LinkedIn (English)', `Immigration practices: how long does one visitor visa file take to get submission-ready?\n\nVisaLedger AI keeps cases, deadlines and documents in one place, with AI suggestions that a person approves. Bangla and English evidence, family fee calculation, biometrics reminders.\n\nTry the demo (synthetic data, no sign-up): ${URL_}\n\nIt is not legal advice and does not file with IRCC.`],
  ['LinkedIn (বাংলা)', `একটি ভিজিটর ভিসার ফাইল জমার জন্য প্রস্তুত করতে আপনার কত সময় লাগে?\n\nVisaLedger AI মামলা, সময়সীমা ও নথি এক জায়গায় রাখে। এআই পরামর্শ দেয়, সিদ্ধান্ত নেন আপনি।\n\nডেমো (কৃত্রিম ডেটা, সাইন-আপ লাগে না): ${URL_}\n\nএটি আইনি পরামর্শ নয় এবং IRCC-তে জমা দেয় না।`],
  ['Facebook professional groups (English)', `For immigration consultants and case coordinators: a free-to-try demo that tracks biometrics deadlines, missing evidence and bilingual client requests. All data is synthetic: ${URL_}\nFeedback from authorized representatives is welcome.`],
  ['Facebook professional groups (বাংলা)', `অভিবাসন পরামর্শক ও কেস কোঅর্ডিনেটরদের জন্য: বায়োমেট্রিক সময়সীমা, অনুপস্থিত নথি ও দ্বিভাষিক অনুরোধের ডেমো। সব ডেটা কৃত্রিম: ${URL_}\nঅনুমোদিত প্রতিনিধিদের মতামত চাই।`],
  ['WhatsApp community, with permission (English)', `Hi all, sharing with the admin's permission: VisaLedger AI demo for visitor visa case tracking (synthetic data): ${URL_}. Reply STOP and I will not message about it again.`],
  ['WhatsApp community, with permission (বাংলা)', `সবাইকে শুভেচ্ছা। অ্যাডমিনের অনুমতি নিয়ে শেয়ার করছি: ভিজিটর ভিসা কেস ট্র্যাকিংয়ের ডেমো (কৃত্রিম ডেটা): ${URL_}। আর বার্তা না চাইলে STOP লিখুন।`],
]
function Copy({ title, text }: { title: string; text: string }) {
  const [done, setDone] = useState(false)
  return <Card title={title}><pre className="whitespace-pre-wrap text-sm">{text}</pre><Button variant="ghost" onClick={() => navigator.clipboard.writeText(text).then(() => setDone(true), () => setDone(false))}>{done ? 'Copied' : 'Copy'}</Button></Card>
}
export function Launch() {
  return (
    <Page title="Launch kit" intro="Manage every immigration case, deadline and document in one place, with AI assistance and human approval.">
      <Card title="Landing page"><Link className="underline" to="/">Problem, benefits, three steps, live demo and FAQ</Link></Card>
      {POSTS.map(([t, x]) => <Copy key={t} title={t} text={x} />)}
      <Card title="Channel plan (Projection)"><Table head={['Channel', 'Target', 'Weekly action']} rows={[['LinkedIn', 'Supervising attorneys', '25 personalized introductions'], ['Professional Facebook communities', 'Coordinators', '2 educational workflow demonstrations'], ['Referral partners', 'Authorized consultants', '5 partner meetings'], ['Live webinars', 'Small practices', '1 bilingual demonstration, 30 qualified registrations']]} /></Card>
      <Card title="First 100 customers (Projection)"><Table head={['Week', 'Action', 'New paid firms']} rows={[['1', 'Interview 20 practice owners; recruit authorized reviewers', '0'], ['2', 'Synthetic workflow demos with 15 Dhaka practices', '5'], ['3', 'Onboard through legal training providers', '10'], ['4', 'Professional consultant networks', '15'], ['5', 'Family-case demos via translation-service referral partners', '15'], ['6', 'Regional webinars with practitioners', '20'], ['7', 'Consent-based customer referrals', '20'], ['8', 'Follow up qualified trials', '15']]} /><p className="text-sm">Projection: 5 + 10 + 15 + 15 + 20 + 20 + 15 = 100 paying firms from 500 qualified trials at 20% conversion. Actual results are tracked separately; none yet.</p></Card>
      <Card title="Pricing (Projection)" id="pricing"><div className="grid gap-3 md:grid-cols-3">{[['Starter', 'BDT 12,000 / US$100'], ['Practice', 'BDT 36,000 / US$300'], ['Enterprise', 'BDT 120,000 / US$1,000']].map(([n, p]) => <div key={n} className="rounded border p-3"><h3 className="font-semibold">{n}</h3><p>{p}</p><p className="text-sm">per firm per month</p></div>)}</div></Card>
      <Card title="30-second demo script"><List items={['0–5s: "Every case, deadline and document in one place." Show the dashboard.', '5–12s: Evidence check on VL-003: 8 of 10 verified, readiness blocked.', '12–18s: Family fees on VL-004: CAD 670.', '18–25s: Bilingual request on VL-006, awaiting approval.', '25–30s: Admin approves; audit trail appears. "AI suggests. You decide."']} /></Card>
    </Page>
  )
}
