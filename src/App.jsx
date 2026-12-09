import './App.css'
import { Routes, Route } from 'react-router-dom'
import Sidebar from './pages/Sidebar'
import Main from './pages/Main'
import Project from './pages/projectView/Project'
import SingleProject from './pages/projectView/SingleProject'
import Backlog from './pages/Backlog'
import History from './pages/history/History'
import Trello from './pages/trello/Trello'
import Settings from './pages/settings/Settings'
import Changelog from './pages/Changelog'
import { labPages } from './pages/lab/labPages'
import TasksProvider from './context/TasksProvider'
import SettingsProvider from './context/SettingsProvider'
import HistoryProvider from './context/HistoryProvider'
import BreaksProvider from './context/BreaksProvider'
import ProjectsProvider from './context/ProjectsProvider'
import FloatingTaskPanel from './components/FloatingTaskPanel'
import PausePanel from './components/PausePanel'

function App() {

   return (
      <SettingsProvider>
         <HistoryProvider>
            <BreaksProvider>
               <ProjectsProvider>
                  <TasksProvider>
                     <div id='app' className='flex h-screen'>
                        <Sidebar className={'w-(--sidebar-w) shrink-0'} />
                        <div className='flex-1 overflow-auto' style={{ background: 'var(--color-bg-base)' }}>
                           <Routes>
                              <Route path='/' element={<Main />} />
                              <Route path='/backlog' element={<Backlog />} />
                              <Route path='/history' element={<History />} />
                              <Route path='/trello' element={<Trello />} />
                              <Route path='/project' element={<Project />} />
                              <Route path='/project/:id' element={<SingleProject />} />
                              <Route path='/settings' element={<Settings />} />
                              <Route path='/changelog' element={<Changelog />} />
                              {labPages.map(({ path, Component }) => (
                                 <Route key={path} path={`/lab/${path}`} element={<Component />} />
                              ))}
                           </Routes>
                        </div>
                        <FloatingTaskPanel />
                        <PausePanel />
                     </div>
                  </TasksProvider>
               </ProjectsProvider>
            </BreaksProvider>
         </HistoryProvider>
      </SettingsProvider>
   )
}

export default App
