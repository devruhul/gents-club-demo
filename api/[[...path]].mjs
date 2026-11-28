import { handleApiRequest } from '../server/api-handler.mjs'

export default {
  fetch(request) {
    return handleApiRequest(request)
  },
}
