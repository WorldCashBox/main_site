export class ReleaseRejected extends Error {
  status: number
  code: string

  constructor(status: number, code: string) {
    super(code)
    this.status = status
    this.code = code
  }
}

export class ReleaseConfigError extends Error {
  code = 'release_unavailable'

  constructor(message = 'release_unavailable') {
    super(message)
  }
}
