import { BrowserRouter, Routes, Route } from 'react-router-dom'
import Hub from './pages/Hub'
import Display from './pages/Display'
import Form from './pages/Form'
import FeedbackDisplay from './pages/FeedbackDisplay'
import FeedbackForm from './pages/FeedbackForm'
import EscapePartidas from './pages/escape/EscapePartidas'
import EscapePreguntas from './pages/escape/EscapePreguntas'
import EscapeAjustes from './pages/escape/EscapeAjustes'
import EscapeIngresarCodigo from './pages/escape/EscapeIngresarCodigo'
import EscapePresentacion from './pages/escape/EscapePresentacion'
import EscapeJuego from './pages/escape/EscapeJuego'
import EscapeFacilitador from './pages/escape/EscapeFacilitador'

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Hub />} />
        <Route path="/emocion" element={<Display />} />
        <Route path="/emocion/enviar" element={<Form />} />
        <Route path="/opinion" element={<FeedbackDisplay />} />
        <Route path="/opinion/enviar" element={<FeedbackForm />} />
        <Route path="/escape" element={<EscapePartidas />} />
        <Route path="/escape/preguntas" element={<EscapePreguntas />} />
        <Route path="/escape/ajustes" element={<EscapeAjustes />} />
        <Route path="/escape/jugar" element={<EscapeIngresarCodigo />} />
        <Route path="/escape/:codigo" element={<EscapePresentacion />} />
        <Route path="/escape/:codigo/jugar" element={<EscapeJuego />} />
        <Route path="/escape/:codigo/facilitador" element={<EscapeFacilitador />} />
      </Routes>
    </BrowserRouter>
  )
}
