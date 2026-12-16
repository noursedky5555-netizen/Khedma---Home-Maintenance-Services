const fs = require('node:fs')

const deny = (reason) => {
  process.stdout.write(JSON.stringify({
    permissionDecision: 'deny',
    permissionDecisionReason: reason,
  }))
}

const askForApproval = (reason) => {
  process.stdout.write(JSON.stringify({
    permissionDecision: 'ask',
    permissionDecisionReason: reason,
  }))
}

try {
  const input = JSON.parse(fs.readFileSync(0, 'utf8'))
  const toolArgs = input.tool_input ?? input.toolArgs
  const toolName = input.tool_name ?? input.toolName ?? ''
  const candidates = []
  const sqlCandidates = []

  function collect(value, key = '') {
    if (typeof value === 'string') {
      if (/(?:path|file|uri|command|cmd|args)/i.test(key)) candidates.push(value)
      if (/(?:sql|query|statement)/i.test(key)) sqlCandidates.push(value)
      return
    }
    if (Array.isArray(value)) {
      for (const item of value) collect(item, key)
      return
    }
    if (value && typeof value === 'object') {
      for (const [childKey, childValue] of Object.entries(value)) collect(childValue, childKey)
    }
  }

  collect(toolArgs)
  const sensitivePath = /(?:^|[\\/\s"'=])(?:\.env(?:\.(?!example(?:[\\/]|$))[^\\/\s"'=]+)?|\.npmrc|\.pypirc|\.aws[\\/]credentials|credentials(?:\.json)?|id_(?:rsa|ed25519)|[^\\/\s"'=]+\.(?:pem|p12|pfx|key))(?=$|[\\/\s"'=])/i
  const blockedPath = candidates.find((candidate) => sensitivePath.test(candidate))

  if (blockedPath) {
    deny('This action references a protected local secret/credential file. Use a sanitized example or an approved secret-management workflow instead.')
  } else if (
    /\b(?:rm\s+-rf|remove-item\b[\s\S]*-recurse|drop\s+(?:table|database|schema)|truncate(?:\s+table)?|delete\s+from|alter\s+(?:table|database)|(?:prisma\s+migrate\s+deploy|npm\s+run\s+db:migrate)|vercel\b[\s\S]*--prod|git\s+push\s+--force(?:-with-lease)?|restore\s+(?:database|snapshot)|terraform\s+(?:apply|destroy)|kubectl\s+delete)\b/i.test(candidates.join('\n')) ||
    /\b(?:insert\s+into|update\b|delete\s+from|drop\b|truncate\b|alter\b|create\b)\b/i.test(sqlCandidates.join('\n')) ||
    /(?:^|[._-])(?:deploy|migrate|restore|delete|drop|truncate|write_sql|run_sql|update|insert|alter|create|push)(?:$|[._-])/i.test(toolName) ||
    (/\b(?:production|prod)\b/i.test(candidates.join('\n')) && /\b(?:deploy|migrate|restore|delete|drop|truncate|update|insert|alter|push)\b/i.test(candidates.join('\n')))
  ) {
    askForApproval('This action may modify data or an external resource, run a migration, or affect production. Stop and obtain explicit human approval before proceeding.')
  } else {
    process.stdout.write('{}')
  }
} catch {
  deny('The secret-file guard could not validate this tool request, so the action was denied.')
}
