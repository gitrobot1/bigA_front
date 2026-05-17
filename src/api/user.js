import request from './request'

/** @param {{ username: string, email: string, password: string, full_name?: string }} data */
export function register(data) {
  return request.post('/v1/users/register', data)
}

/** OAuth2 密码模式登录 */
export function login(username, password) {
  const body = new URLSearchParams()
  body.append('username', username)
  body.append('password', password)
  return request.post('/v1/users/login', body, {
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
  })
}

export function getCurrentUser() {
  return request.get('/v1/users/me')
}
