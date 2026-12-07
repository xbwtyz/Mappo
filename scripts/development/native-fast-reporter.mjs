// Actual test outcomes, including selected-case skips. Never a qualification reporter.
export default async function* fastReporter(events){for await(const e of events)if(['test:pass','test:fail'].includes(e.type))yield JSON.stringify({event:e.type,name:e.data.name,file:e.data.file??null,nesting:e.data.nesting??0,skip:!!e.data.skip,todo:!!e.data.todo})+'\n';}
