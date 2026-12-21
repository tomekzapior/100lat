export type AvatarTone = 'berry' | 'sun' | 'mint' | 'sky' | 'plum'

export interface Person {
  id: string
  name: string
  nickname: string
  birthdayMd: string
  about: string
  avatarUrl?: string
  avatarTone: AvatarTone
  isAdmin: boolean
  isActive: boolean
  createdAt: string
}

export type PersonInput = Omit<Person, 'id' | 'isActive' | 'createdAt'>

export type SignatureStyle = 'full-name' | 'nickname' | 'first-name'

export interface Wish {
  id: string
  recipientId: string
  authorId: string
  appreciationText: string
  wishText: string
  signatureStyle: SignatureStyle
  signatureLabel: string
  wishYear: number
  createdAt: string
}

export type WishInput = Omit<Wish, 'id' | 'signatureLabel' | 'wishYear' | 'createdAt'>

export interface DemoState {
  version: 1
  generatedOn: string
  people: Person[]
  wishes: Wish[]
}

export interface DemoDataContextValue {
  people: Person[]
  wishes: Wish[]
  referenceDate: Date
  resetCount: number
  resetMessage: string
  isLoading: boolean
  persistFailed: boolean
  isAdminUnlocked: boolean
  unlockAdmin: () => void
  addWish: (input: WishInput) => boolean
  addPerson: (input: PersonInput) => Person | null
  updatePerson: (id: string, input: PersonInput) => Person | null
  setPersonActive: (id: string, isActive: boolean) => void
  resetDemo: () => void
}
