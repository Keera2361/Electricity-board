import React from 'react'
import {BrowserRouter , Routes , Route} from 'react-router-dom'
import Home from './component/screens/Home'
import Header from './component/Header'
import EditApplicant from './component/screens/EditApplicant'
import Stats from './component/screens/Stats'
import Login from './component/screens/Login'

function App() {
  return (
    <>
      <BrowserRouter>
      <Header/>
        <Routes>
          <Route path='/' element={<Home/>}/>
          <Route path='/editApplicant/:id' element={<EditApplicant/>}/>
          <Route path='/StatisticsCollection/' element={<Stats/>}/>
          <Route path='/login/' element={<Login/>}/>
          <Route path='/login' element={<Login/>}/>
        </Routes>
      </BrowserRouter>
    </>
  )
}

export default App