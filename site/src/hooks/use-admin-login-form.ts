import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import { getPostLoginPath } from '../config/auth-redirect'
import {
  NETWORK_ERROR_MESSAGE,
  SERVER_DOWN_MESSAGE,
} from '../constants/network'
import { useAuthStore } from '../store/auth-store'
import { useServerReachability } from './use-server-reachability'
import {
  adminLoginSchema,
  type AdminLoginFormValues,
} from '../validators/admin-login-schema'

export function useAdminLoginForm() {
  const loginUser = useAuthStore((s) => s.login)
  const loading = useAuthStore((s) => s.loading)
  const error = useAuthStore((s) => s.error)
  const clearError = useAuthStore((s) => s.clearError)
  const sessionEndedNotice = useAuthStore((s) => s.sessionEndedNotice)
  const dismissSessionEndedNotice = useAuthStore((s) => s.dismissSessionEndedNotice)
  const navigate = useNavigate()
  const { reachable, recheck } = useServerReachability()

  const form = useForm<AdminLoginFormValues>({
    resolver: zodResolver(adminLoginSchema),
    defaultValues: { email: '', password: '' },
  })

  const onSubmit = form.handleSubmit(async (values) => {
    clearError()
    // With the notice up, check the server first; a sign-in it can't answer only adds a second error.
    if (reachable === false && !(await recheck())) {
      toast.error(navigator.onLine ? SERVER_DOWN_MESSAGE : NETWORK_ERROR_MESSAGE)
      return
    }
    const user = await loginUser({
      email: values.email,
      password: values.password,
    })

    if (user) {
      toast.success('Signed in successfully')
      navigate(getPostLoginPath(user.role))
      return
    }

    const message =
      useAuthStore.getState().error ?? 'Sign in failed. Check your credentials.'
    toast.error(message)
    void recheck()
  })

  return {
    form,
    onSubmit,
    loading,
    error,
    sessionEndedNotice,
    onDismissSessionEndedNotice: dismissSessionEndedNotice,
    offline: reachable === false,
  }
}
