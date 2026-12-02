import assert from 'node:assert/strict'
import test from 'node:test'
import { baseUrlError, cleanName, cleanToken, fileNameError, integerError, nameError, typingName } from '../lib/text'

test('names never start with a space or hold two spaces, and are trimmed when finished', () => {
  assert.equal(typingName('  Blink'), 'Blink')
  assert.equal(typingName('Blink  '), 'Blink ', 'one trailing space stays while typing the next word')
  assert.equal(typingName('Blink    two   words'), 'Blink two words')
  assert.equal(typingName('tab\there\nnewline'), 'tab here newline')
  assert.equal(typingName('non  breaking'), 'non breaking')
  assert.equal(typingName(' '), '')
  assert.equal(cleanName('  Blink   test  '), 'Blink test')
  assert.equal(nameError('    ', 'Project name'), 'Project name is required.')
  assert.equal(nameError('x'.repeat(101), 'Project name'), 'Project name must be 100 characters or fewer.')
  assert.equal(nameError('  ok  ', 'Project name'), null)
})

test('identifiers drop all whitespace', () => {
  assert.equal(cleanToken(' sk-abc 123\n'), 'sk-abc123')
})

test('file names are validated with a specific message', () => {
  const taken = ['sketch.ino', 'Helper.h']
  assert.equal(fileNameError('motor.cpp', taken), null)
  assert.match(fileNameError('', taken)!, /required/)
  assert.match(fileNameError('my file.h', taken)!, /spaces/)
  assert.match(fileNameError('a/b.h', taken)!, /letters, numbers/)
  assert.match(fileNameError('..h', taken)!, /dot/)
  assert.match(fileNameError('.env', taken)!, /dot/)
  assert.match(fileNameError('readme', taken)!, /extension/)
  assert.match(fileNameError('helper.h', taken)!, /already exists/, 'names differing only by case collide on some systems')
})

test('provider URL and number fields are checked', () => {
  assert.equal(baseUrlError('http://localhost:11434/v1'), null)
  assert.match(baseUrlError('')!, /required/)
  assert.match(baseUrlError('localhost:11434')!, /http/)
  assert.match(baseUrlError('not a url')!, /full URL/)
  assert.match(baseUrlError('https://user:pass@host/v1')!, /credentials/)
  assert.equal(integerError('8192', 'Max tokens', 512, 32768), null)
  assert.match(integerError('', 'Max tokens', 512, 32768)!, /whole number/)
  assert.match(integerError('12.5', 'Max tokens', 512, 32768)!, /whole number/)
  assert.match(integerError('100', 'Max tokens', 512, 32768)!, /between 512 and 32768/)
})
