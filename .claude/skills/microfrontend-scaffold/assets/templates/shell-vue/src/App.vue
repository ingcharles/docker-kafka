<script setup lang="ts">
import { onMounted, ref } from 'vue';
import Layout from './Layout.vue';
import Login from './Login.vue';
import { restoreSession, type Session } from './session';

// undefined = comprobando sesión · null = sin sesión (pantalla de login) · Session = dentro
const session = ref<Session | null | undefined>(undefined);
onMounted(async () => (session.value = await restoreSession()));
</script>

<template>
  <div v-if="session === undefined" class="login-page">
    <p class="loading" role="status">Cargando…</p>
  </div>
  <Login v-else-if="!session" @login="session = $event" />
  <Layout v-else :session="session" @logout="session = null" />
</template>
