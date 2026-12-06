// Shared native numeric/identity primitives; no error or engine dependencies.
export const NW_NATIVE_LIMITS=Object.freeze({coordinate:100000,entities:9216,relations:10240,namespaces:256,vertices:128,rings:16,polygons:8,path:128,ports:64,rules:8192,locks:8192,work:6000000});
export const NW_NATIVE_ADDRESS_PATTERN=/^e:([a-f0-9]{32}):([1-9][0-9]{0,15})$/;

// Largest possible displacement between two coordinates in the existing native world envelope.
// Fixed opt-in Treasury research allowance, not a native structural limit.
export const NW_RESEARCH_EDIT_WORK=8000000;
export const NW_TRANSLATION_MAX=2*NW_NATIVE_LIMITS.coordinate;
