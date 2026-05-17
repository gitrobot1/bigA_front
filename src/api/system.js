import axios from 'axios'

const http = axios.create({
  timeout: 180000,
})

export function getHealth() {
  return http.get('/health').then((res) => res.data)
}
