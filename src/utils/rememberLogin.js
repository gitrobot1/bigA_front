/** 本机记住登录（仅当前浏览器，非加密存储，请勿在公共设备勾选） */
const STORAGE_KEY = 'biga_remember_login'

function encode(text) {
  try {
    return btoa(encodeURIComponent(text))
  } catch {
    return text
  }
}

function decode(encoded) {
  try {
    return decodeURIComponent(atob(encoded))
  } catch {
    return ''
  }
}

/** @returns {{ remember: boolean, username: string, password: string }} */
export function loadRememberLogin() {
  const raw = localStorage.getItem(STORAGE_KEY)
  if (!raw) {
    return { remember: false, username: '', password: '' }
  }
  try {
    const data = JSON.parse(raw)
    if (!data?.remember) {
      return { remember: false, username: '', password: '' }
    }
    return {
      remember: true,
      username: data.username || '',
      password: data.password ? decode(data.password) : '',
    }
  } catch {
    return { remember: false, username: '', password: '' }
  }
}

/** @param {string} username @param {string} password */
export function saveRememberLogin(username, password) {
  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify({
      remember: true,
      username: username.trim(),
      password: encode(password),
    }),
  )
}

export function clearRememberLogin() {
  localStorage.removeItem(STORAGE_KEY)
}
