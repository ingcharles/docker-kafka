<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { getConfig, login, type Session } from './session';

const emit = defineEmits<{ login: [session: Session] }>();
const username = ref('');
const password = ref('');
const error = ref<string>();
const busy = ref(false);
const hint = ref<string>();

onMounted(() => getConfig().then((c) => (hint.value = c.loginHint)).catch(() => undefined));

async function submit() {
  busy.value = true;
  error.value = undefined;
  try {
    emit('login', await login(username.value.trim(), password.value));
  } catch (e) {
    error.value = (e as Error).message;
    busy.value = false;
  }
}
</script>

<template>
  <main class="login-page">
    <form class="login-card" @submit.prevent="submit">
      <div class="login-brand">
        <span class="brand-mark" aria-hidden="true">__INITIAL__</span>
        <h1>__PROJECT__</h1>
      </div>
      <p class="lead">Inicia sesión para continuar.</p>
      <p v-if="error" class="alert" role="alert">{{ error }}</p>
      <div class="field">
        <label for="username">Usuario</label>
        <input id="username" v-model="username" name="username" autocomplete="username" required autofocus />
      </div>
      <div class="field">
        <label for="password">Contraseña</label>
        <input id="password" v-model="password" name="password" type="password" autocomplete="current-password" required />
      </div>
      <button class="btn btn-block" type="submit" :disabled="busy">{{ busy ? 'Entrando…' : 'Entrar' }}</button>
      <p v-if="hint" class="hint">{{ hint }}</p>
    </form>
  </main>
</template>
