import { Route, Routes } from 'react-router-dom'
import Layout from './components/Layout'
import { CaseDetail, Cases, Dashboard, Deadlines, EvidencePage, Fees } from './pages/app'
import { Forms, Interview, Messages, Settings } from './pages/appAi'
import { Admin, Audit } from './pages/admin'
import { DemoAdmin, DemoUser, Features, Landing, NotFound } from './pages/public'
import { ArchitecturePage, DataPage, DocsPage, SecurityPage } from './pages/docs'
import { Pitchdeck, Presentation } from './pages/slides'
import { Launch } from './pages/launch'

export default function App() {
  return (
    <Routes><Route element={<Layout />}>
      <Route index element={<Landing />} />
      <Route path="app" element={<Dashboard />} /><Route path="app/cases" element={<Cases />} /><Route path="app/cases/:id" element={<CaseDetail />} />
      <Route path="app/deadlines" element={<Deadlines />} /><Route path="app/evidence" element={<EvidencePage />} /><Route path="app/fees" element={<Fees />} />
      <Route path="app/interview" element={<Interview />} /><Route path="app/messages" element={<Messages />} /><Route path="app/forms" element={<Forms />} /><Route path="app/settings" element={<Settings />} />
      <Route path="features" element={<Features />} /><Route path="demo-user" element={<DemoUser />} /><Route path="demo-admin" element={<DemoAdmin />} />
      <Route path="admin" element={<Admin />} /><Route path="audit" element={<Audit />} /><Route path="data" element={<DataPage />} /><Route path="security" element={<SecurityPage />} />
      <Route path="architecture" element={<ArchitecturePage />} /><Route path="presentation" element={<Presentation />} /><Route path="pitchdeck" element={<Pitchdeck />} />
      <Route path="launch" element={<Launch />} /><Route path="docs" element={<DocsPage />} /><Route path="*" element={<NotFound />} />
    </Route></Routes>
  )
}
