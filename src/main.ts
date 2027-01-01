import '@fontsource/figtree/500.css'
import '@fontsource/figtree/600.css'
import '@fontsource/figtree/700.css'
import './styles.css'
import { createApp } from 'vue'
import App from './App.vue'
import { preloadArt } from './components/art'
import { router } from './router'

createApp(App).use(router).mount('#app')
preloadArt()
