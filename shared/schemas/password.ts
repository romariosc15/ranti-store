import { z } from './zod'

export const PASSWORD_MIN_LENGTH = 8

export const recoverPasswordSchema = z.object({
  email: z.email('Ingresa un correo válido').max(254),
})

export const newPasswordSchema = z
  .object({
    password: z
      .string()
      .min(PASSWORD_MIN_LENGTH, `Mínimo ${PASSWORD_MIN_LENGTH} caracteres`)
      .max(72, 'Máximo 72 caracteres')
      .regex(/[a-zA-Z]/, 'Incluye al menos una letra')
      .regex(/\d/, 'Incluye al menos un número'),
    confirm: z.string(),
  })
  .refine(data => data.password === data.confirm, {
    message: 'Las contraseñas no coinciden',
    path: ['confirm'],
  })

export type NewPasswordInput = z.input<typeof newPasswordSchema>
