import '@fontsource/figtree/500.css'
import '@fontsource/figtree/600.css'
import '@fontsource/figtree/700.css'
import './styles.css'
import { createApp } from 'vue'
import App from './App.vue'
import { preloadArt } from './components/art'
import { router } from './router'
import { keepUpToDate } from './update'

createApp(App).use(router).mount('#app')
keepUpToDate()
preloadArt()

// Demande au navigateur de ne pas effacer l'historique quand il manque de place.
void navigator.storage?.persist?.().catch(() => false)
