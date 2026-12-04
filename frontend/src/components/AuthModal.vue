<script setup>
import { onMounted, reactive, ref, watch } from 'vue';
import { login, register } from '../api.js';
import { startSession } from '../auth.js';

const emit = defineEmits(['close']);

const dialog = ref(null);
const creating = ref(false);
const form = reactive({ fname: '', lname: '', email: '', password: '' });
const confirmation = ref('');
const error = ref('');
const saving = ref(false);

watch(creating, () => (error.value = ''));

// showModal gives the backdrop, keeps focus inside and closes on Escape.
onMounted(() => dialog.value.showModal());

// Only a press that starts on the backdrop closes, so dragging out of a field doesn't.
function pressed(event) {
  if (event.target === dialog.value) dialog.value.close();
}

async function submit() {
  error.value = '';
  if (creating.value && form.password !== confirmation.value) {
    error.value = 'Passwords do not match';
    return;
  }
  saving.value = true;
  try {
    startSession(await (creating.value ? register(form) : login({ email: form.email, password: form.password })));
    dialog.value?.close();
  } catch (e) {
    error.value = e.message;
  } finally {
    saving.value = false;
  }
}
</script>

<template>
  <dialog ref="dialog" class="auth-modal" aria-labelledby="auth-title" @mousedown="pressed" @close="emit('close')">
    <div class="auth-body">
      <button type="button" class="auth-close" aria-label="Close" @click="dialog.close()">×</button>

      <div class="switch" :class="{ right: creating }">
        <button type="button" :aria-pressed="!creating" @click="creating = false">Sign In</button>
        <button type="button" :aria-pressed="creating" @click="creating = true">Create Account</button>
      </div>

      <h2 id="auth-title">{{ creating ? 'Create Account' : 'Welcome Back' }}</h2>

      <form @submit.prevent="submit">
        <div v-if="creating" class="row">
          <label>
            First name
            <input v-model="form.fname" autocomplete="given-name" required maxlength="100" />
          </label>
          <label>
            Last name
            <input v-model="form.lname" autocomplete="family-name" required maxlength="100" />
          </label>
        </div>
        <label>
          Email address
          <input v-model="form.email" type="email" autocomplete="email" required maxlength="100" autofocus />
        </label>
        <label>
          Password
          <input
            v-model="form.password"
            type="password"
            :autocomplete="creating ? 'new-password' : 'current-password'"
            :minlength="creating ? 8 : undefined"
            :placeholder="creating ? '8 to 128 characters' : undefined"
            required
            maxlength="128"
          />
        </label>
        <label v-if="creating">
          Confirm password
          <input v-model="confirmation" type="password" autocomplete="new-password" required maxlength="128" />
        </label>
        <p v-if="error" class="error" role="alert">{{ error }}</p>
        <button type="submit" :disabled="saving">{{ creating ? 'Create Account' : 'Sign In' }}</button>
      </form>
    </div>
  </dialog>
</template>
