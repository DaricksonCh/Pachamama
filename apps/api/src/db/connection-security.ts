const LOOPBACK_HOSTS = new Set(['localhost', '127.0.0.1', '[::1]']);

/**
 * mysql2 >= 3.26 no pide la clave pública RSA del servidor (caching_sha2_password) sin TLS, porque
 * alguien en la red podría sustituirla y recuperar la contraseña. En la propia máquina no hay red
 * de por medio, así que se permite solo ahí. Una BD en otro host necesita TLS o la clave fijada.
 */
export function connectionSecurity(url: string): { allowPublicKeyRetrieval: boolean } {
  return { allowPublicKeyRetrieval: LOOPBACK_HOSTS.has(new URL(url).hostname.toLowerCase()) };
}
