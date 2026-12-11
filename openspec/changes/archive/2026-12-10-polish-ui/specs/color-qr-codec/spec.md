# Spec Delta

## MODIFIED Requirements

### Requirement: Size of original content
The system MUST NOT encode, or return from decoding, content that is larger than 10,000 bytes before compression.

#### Scenario: Too large to pack
- **WHEN** content of more than 10,000 bytes is given
- **THEN** it is rejected with an error that states the limit

#### Scenario: Expanding too far
- **WHEN** a code's compressed content would expand beyond the limit
- **THEN** decoding fails and no data is returned
