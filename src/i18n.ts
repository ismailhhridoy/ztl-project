import { useStore } from './store'
const BN: Record<string, string> = {
  Home: 'হোম', Workspace: 'কর্মক্ষেত্র', Features: 'বৈশিষ্ট্য', 'Demo user': 'ডেমো ব্যবহারকারী', 'Demo admin': 'ডেমো অ্যাডমিন', Admin: 'অ্যাডমিন', Audit: 'অডিট', Data: 'ডেটা', Security: 'নিরাপত্তা', Architecture: 'স্থাপত্য', Presentation: 'উপস্থাপনা', 'Pitch deck': 'পিচ ডেক', 'Launch kit': 'লঞ্চ কিট', Docs: 'নথিপত্র',
  Dashboard: 'ড্যাশবোর্ড', Cases: 'মামলা', Deadlines: 'সময়সীমা', Evidence: 'প্রমাণ নথি', Fees: 'ফি', Interview: 'সাক্ষাৎকার', Messages: 'বার্তা', Forms: 'ফর্ম', Settings: 'সেটিংস',
  'Start intake': 'ইনটেক শুরু করুন', 'Confirm notice': 'নোটিশ নিশ্চিত করুন', 'Check evidence': 'প্রমাণ যাচাই করুন', 'Calculate fees': 'ফি হিসাব করুন', 'Start practice': 'অনুশীলন শুরু করুন', 'Draft bilingual request': 'দ্বিভাষিক অনুরোধ তৈরি করুন', 'Generate draft': 'খসড়া তৈরি করুন', Approve: 'অনুমোদন', Reject: 'প্রত্যাখ্যান', Accept: 'গ্রহণ', Edit: 'সম্পাদনা',
  'Try the live demo': 'লাইভ ডেমো দেখুন', 'Reset demo data': 'ডেমো ডেটা রিসেট',
  'AI-assisted. Synthetic demo data. Legal advice is not provided.': 'এআই-সহায়তাপ্রাপ্ত। কৃত্রিম ডেমো ডেটা। আইনি পরামর্শ দেওয়া হয় না।',
  'Manage every immigration case, deadline and document in one place, with AI assistance and human approval.': 'প্রতিটি অভিবাসন মামলা, সময়সীমা ও নথি এক জায়গায় পরিচালনা করুন, এআই সহায়তা ও মানুষের অনুমোদনসহ।',
}
export function useT() {
  const { lang } = useStore()
  return (s: string) => (lang === 'bn' ? BN[s] ?? s : s)
}
