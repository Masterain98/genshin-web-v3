import axios from 'axios'

function fetchConfig() {
  const url = !import.meta.env.DEV
    ? `https://assets.yuanshen.site/webapp.json?r=${Math.random()}`
    : `https://assets.yuanshen.site/webapp-preview.json?r=${Math.random()}`
  return axios
    .get(url)
    .then(res => res.data || {})
    .catch(() => ({}))
}

export { fetchConfig }
