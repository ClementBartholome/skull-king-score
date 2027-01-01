<script setup lang="ts">
import { computed, nextTick, ref } from 'vue'
import { backupName, readBackup, writeBackup } from '../backup'
import { plural } from '../format'
import { useMindUpStore } from '../games/mind-up/store'
import { saveFile } from '../saveFile'
import { useGameStore } from '../stores/game'

const skullKing = useGameStore()
const mindUp = useMindUpStore()

const picker = ref<HTMLInputElement>()
const message = ref('')
const saving = ref(false)
const isEmpty = computed(() => [skullKing.state, mindUp.state].every(({ current, history }) => !current && !history.length))
const version = `Version du ${new Intl.DateTimeFormat('fr', { dateStyle: 'long' }).format(new Date(__APP_VERSION__.date))} (${__APP_VERSION__.commit})`

async function save() {
  message.value = ''
  saving.value = true
  const now = new Date()
  const result = await saveFile(backupName(now), writeBackup(skullKing.state, mindUp.state, now)).finally(() => (saving.value = false))
  if (result === 'downloaded') message.value = 'Le fichier est dans les téléchargements. Gardez-en une copie ailleurs que sur ce téléphone.'
}

async function restore(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return
  message.value = await restoreFrom(file)
  // Permet de choisir à nouveau le même fichier.
  input.value = ''
}

async function restoreFrom(file: File): Promise<string> {
  const backup = readBackup(await file.text().catch(() => ''))
  if (backup === 'not-a-backup') return 'Ce fichier n\'est pas une sauvegarde de Ludii. Rien n\'a changé.'
  if (backup === 'too-recent') return 'Cette sauvegarde vient d\'une version plus récente. Fermez puis rouvrez Ludii pour la mettre à jour.'
  const restored = [
    { name: 'Skull King', ...skullKing.restore(backup.skullKing) },
    { name: 'Mind Up', ...mindUp.restore(backup.mindUp) },
  ]
  await nextTick()
  if (skullKing.saveFailed.value || mindUp.saveFailed.value) return 'Le téléphone refuse d\'enregistrer : les parties restaurées disparaîtront à la fermeture.'
  const added = restored.reduce((sum, game) => sum + game.added, 0)
  const lines = added ? [`${plural(added, 'partie restaurée', 'parties restaurées')}.`] : []
  for (const { name, resumed, waiting } of restored) {
    if (resumed) lines.push(`La partie de ${name} en cours vous attend sur l'accueil.`)
    if (waiting?.kind === 'other') lines.push(`La partie de ${name} en cours dans la sauvegarde n'a pas été reprise, car une autre est ouverte. Terminez celle-ci, puis restaurez à nouveau.`)
    if (waiting?.kind === 'same') lines.push(`La sauvegarde contient aussi votre partie de ${name} en cours, avec ${plural(waiting.rounds, 'manche')}. Pour prendre cette version, supprimez la partie en cours, puis restaurez à nouveau.`)
  }
  if (backup.unreadable) lines.push(`${plural(backup.unreadable, 'partie illisible ignorée', 'parties illisibles ignorées')}.`)
  return lines.join(' ') || 'Aucune partie à ajouter.'
}
</script>

<template>
  <section aria-labelledby="backup-title">
    <h2 id="backup-title">Sauvegarde</h2>
    <p>Les parties ne sont que sur ce téléphone. Gardez-en une copie dans un fichier. Restaurer ajoute les parties manquantes, sans rien effacer.</p>
    <div :class="{ two: !isEmpty }">
      <button v-if="!isEmpty" type="button" class="btn" :disabled="saving" @click="save">Sauvegarder</button>
      <button type="button" class="btn" @click="picker?.click()">Restaurer</button>
    </div>
    <input ref="picker" type="file" hidden @change="restore" />
    <p class="message" role="status">{{ message }}</p>
    <p class="version">{{ version }}</p>
  </section>
</template>

<style scoped>
section {
  display: flex;
  flex-direction: column;
  gap: 10px;
}
p {
  font-size: 14px;
  color: var(--soft);
}
.btn {
  padding: 6px 8px;
}
.message {
  color: var(--ink);
  font-weight: 600;
}
.message:empty {
  display: none;
}
.version {
  margin-top: 6px;
}
</style>
