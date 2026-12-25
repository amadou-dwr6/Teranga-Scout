import { useEffect } from 'react'
import { Route, Routes, useLocation } from 'react-router-dom'
import { Layout } from './ui/Layout'
import { ButtonLink, Empty, Loading } from './ui/kit'
import { useApp } from './ui/hooks'
import { Accueil } from './pages/Accueil'
import { Fil } from './pages/Fil'
import { Inscription } from './pages/Inscription'
import { MesProfils } from './pages/MesProfils'
import { NouveauMineur, ModifierProfil } from './pages/FormulaireProfil'
import { FicheJoueur } from './pages/FicheJoueur'
import { Recherche } from './pages/Recherche'
import { Admin } from './pages/Admin'
import { Agent, Agents } from './pages/Agents'
import { Compte } from './pages/Compte'
import { Essai, Essais, PublierEssai } from './pages/Essais'
import { MonClub } from './pages/MonClub'
import { Protection } from './pages/Protection'
import { Comparer, Suivi } from './pages/Suivi'
import { Demande, Demandes } from './pages/Demandes'

export function App() {
  const { me, ready } = useApp()
  const { pathname } = useLocation()
  useEffect(() => {
    // Accolades nécessaires : scrollTo peut renvoyer une promesse, que React prendrait pour un nettoyage.
    void window.scrollTo(0, 0)
  }, [pathname])
  if (!ready) return <Loading />
  return (
    <Layout>
      <Routes>
        <Route path="/" element={me ? <Fil /> : <Accueil />} />
        <Route path="/inscription" element={<Inscription />} />
        <Route path="/profils" element={<MesProfils />} />
        <Route path="/profils/nouveau" element={<NouveauMineur />} />
        <Route path="/joueurs/:id" element={<FicheJoueur />} />
        <Route path="/joueurs/:id/modifier" element={<ModifierProfil />} />
        <Route path="/recherche" element={<Recherche />} />
        <Route path="/demandes" element={<Demandes />} />
        <Route path="/demandes/:id" element={<Demande />} />
        <Route path="/suivi" element={<Suivi />} />
        <Route path="/comparer/:ids" element={<Comparer />} />
        <Route path="/essais" element={<Essais />} />
        <Route path="/essais/nouveau" element={<PublierEssai />} />
        <Route path="/essais/:id" element={<Essai />} />
        <Route path="/agents" element={<Agents />} />
        <Route path="/agents/:id" element={<Agent />} />
        <Route path="/club" element={<MonClub />} />
        <Route path="/compte" element={<Compte />} />
        <Route path="/protection" element={<Protection />} />
        <Route path="/admin" element={<Admin />} />
        <Route path="*" element={<div className="wrap py-10"><Empty title="Page introuvable"><ButtonLink to="/">Retour à l’accueil</ButtonLink></Empty></div>} />
      </Routes>
    </Layout>
  )
}
