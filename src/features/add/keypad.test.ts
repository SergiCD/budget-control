import { describe, expect, it } from 'vitest'
import { parseEuroInput } from '@/domain'
import { displayAmount, keyFromKeyboard, press, toDraftAmount, typedAmount, type Key } from './keypad'

const type = (keys: Key[]) => keys.reduce(press, '')

describe('press', () => {
  it('builds an amount digit by digit', () => {
    expect(type(['1', '2', ',', '5'])).toBe('12,5')
  })

  it('starts with "0," when the comma comes first', () => {
    expect(type([','])).toBe('0,')
  })

  it('ignores a second comma and a third decimal', () => {
    expect(type(['4', ',', '9', ',', '9', '1'])).toBe('4,99')
  })

  it('replaces a lone zero instead of piling zeros up', () => {
    expect(type(['0', '0', '7'])).toBe('7')
  })

  it('stops at six whole digits', () => {
    expect(type(['1', '2', '3', '4', '5', '6', '7'])).toBe('123456')
  })

  it('deletes the last character, and does nothing on empty', () => {
    expect(press('12,5', 'back')).toBe('12,')
    expect(press('', 'back')).toBe('')
  })
})

describe('toDraftAmount', () => {
  it('drops a trailing comma so the rules can read it', () => {
    expect(toDraftAmount('12,')).toBe('12')
    expect(parseEuroInput(toDraftAmount('12,'))).toBe(1200)
  })
})

describe('typedAmount', () => {
  it('writes cents the way the keypad types them', () => {
    expect(typedAmount(1250)).toBe('12,50')
    expect(typedAmount(1205)).toBe('12,05')
    expect(typedAmount(1200)).toBe('12')
    expect(typedAmount(99)).toBe('0,99')
  })

  it.each([1, 99, 1200, 1250, 150000, 10_000_000])('survives a round trip through the rules: %i cents', (cents) => {
    expect(parseEuroInput(typedAmount(cents))).toBe(cents)
  })
})

describe('displayAmount', () => {
  it('groups thousands with dots and keeps the decimals', () => {
    expect(displayAmount('1500,5')).toBe('1.500,5')
    expect(displayAmount('123456')).toBe('123.456')
  })

  it('shows 0 when nothing is typed', () => {
    expect(displayAmount('')).toBe('0')
  })
})

describe('keyFromKeyboard', () => {
  it('reads digits, both decimal marks and Backspace', () => {
    expect(keyFromKeyboard('7')).toBe('7')
    expect(keyFromKeyboard('.')).toBe(',')
    expect(keyFromKeyboard('Backspace')).toBe('back')
    expect(keyFromKeyboard('a')).toBeNull()
  })
})
