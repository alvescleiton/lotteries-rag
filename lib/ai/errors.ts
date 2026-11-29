export class AIUnavailableError extends Error {
  override name = 'AIUnavailableError'

  constructor(options?: ErrorOptions) {
    super('O serviço de IA está indisponível', options)
  }
}
