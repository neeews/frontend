import { BrowserRouter, Routes, Route } from 'react-router-dom'
import LoginPage from './pages/LoginPage'
import ForgotPasswordPage from './pages/ForgotPasswordPage'
import SignupPage from './pages/SignupPage'
import MainPage from './pages/MainPage'
import ArticleDetailPage from './pages/ArticleDetailPage'
import RecentPage from './pages/RecentPage'
import CategoryPage from './pages/CategoryPage'
import SearchPage from './pages/SearchPage'
import MyPage from './pages/MyPage'
import PrivacyPolicyPage from './pages/PrivacyPolicyPage'
import TermsPage from './pages/TermsPage'
import AdminPage from './pages/AdminPage'
import AiHomePage from './pages/ai/AiHomePage'
import AiModelsPage from './pages/ai/AiModelsPage'
import AiPapersPage from './pages/ai/AiPapersPage'
import AiStackPage from './pages/ai/AiStackPage'
import PrivateRoute from './components/PrivateRoute'
import AdminRoute from './components/AdminRoute'
import ScrollToTop from './components/ScrollToTop'
import VisitTracker from './components/VisitTracker'
import { AI_CATEGORY } from './constants/desks'

function App() {
  return (
    <BrowserRouter>
      <ScrollToTop />
      <VisitTracker />
      <Routes>
        {/* 뉴스 데스크 */}
        <Route path="/" element={<MainPage />} />
        <Route path="/recent" element={<RecentPage />} />
        <Route path="/category/:name" element={<CategoryPage />} />

        {/* AI 데스크 */}
        <Route path="/ai" element={<AiHomePage />} />
        <Route path="/ai/news" element={<CategoryPage key="ai-news" category={AI_CATEGORY} desk="ai" />} />
        <Route path="/ai/models" element={<AiModelsPage />} />
        <Route path="/ai/papers" element={<AiPapersPage />} />
        <Route path="/ai/stack" element={<AiStackPage />} />

        {/* 두 데스크 공통 */}
        <Route path="/articles/:id" element={<ArticleDetailPage />} />
        <Route path="/search" element={<SearchPage />} />

        <Route path="/login" element={<LoginPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/signup" element={<SignupPage />} />
        <Route path="/privacy" element={<PrivacyPolicyPage />} />
        <Route path="/terms" element={<TermsPage />} />
        <Route path="/mypage" element={<PrivateRoute><MyPage /></PrivateRoute>} />
        <Route path="/admin" element={<AdminRoute><AdminPage /></AdminRoute>} />
      </Routes>
    </BrowserRouter>
  )
}

export default App
