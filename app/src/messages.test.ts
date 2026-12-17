import { describe, expect, it } from "vitest"
import { connectionLabel, isNetworkError, isUniqueViolation, remoteTagMessage } from "./sync"

describe("remoteTagMessage", () => {
  it("inclui o nome quando informado", () => {
    expect(remoteTagMessage("Ana")).toBe("Ana alterou a etiqueta deste cartão")
  })
  it("usa mensagem genérica para nome vazio ou ausente", () => {
    expect(remoteTagMessage("")).toBe("a etiqueta foi alterada")
    expect(remoteTagMessage(undefined)).toBe("a etiqueta foi alterada")
  })
  it("usa mensagem genérica para nome só com espaços", () => {
    expect(remoteTagMessage("   ")).toBe("a etiqueta foi alterada")
  })
})

describe("connectionLabel", () => {
  it("cobre os três estados", () => {
    expect(connectionLabel(false, false)).toBe("sem servidor configurado")
    expect(connectionLabel(false, true)).toBe("sem servidor configurado")
    expect(connectionLabel(true, true)).toBe("sincronizado")
    expect(connectionLabel(true, false)).toBe("offline — alterações locais")
  })
})

describe("isNetworkError", () => {
  it("é verdadeiro para status 0", () => {
    expect(isNetworkError({ status: 0 })).toBe(true)
  })
  it("é falso para outros status e valores não-objeto", () => {
    expect(isNetworkError({ status: 400 })).toBe(false)
    expect(isNetworkError(new Error("x"))).toBe(false)
    expect(isNetworkError(null)).toBe(false)
    expect(isNetworkError("erro")).toBe(false)
  })
})

describe("isUniqueViolation", () => {
  it("detecta status 400 com card_id em response.data", () => {
    expect(isUniqueViolation({ status: 400, response: { data: { card_id: { code: "validation_not_unique" } } } })).toBe(true)
  })
  it("detecta status 400 com card_id em data.data", () => {
    expect(isUniqueViolation({ status: 400, data: { data: { card_id: {} } } })).toBe(true)
  })
  it("é falso para outro campo, outro status ou sem dados", () => {
    expect(isUniqueViolation({ status: 400, response: { data: { tag: {} } } })).toBe(false)
    expect(isUniqueViolation({ status: 500, response: { data: { card_id: {} } } })).toBe(false)
    expect(isUniqueViolation({ status: 400 })).toBe(false)
    expect(isUniqueViolation(undefined)).toBe(false)
  })
})
