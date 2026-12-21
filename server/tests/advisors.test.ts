import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { recommendDeploymentModel } from '../src/services/deploymentAdvisorEngine.js';
import { recommendServiceModel } from '../src/services/serviceAdvisorEngine.js';

describe('Transparent Rule-Based Advisors', () => {
  it('recommends IaaS for full-control, high-expertise custom backend with strict security', () => {
    const result = recommendServiceModel({
      applicationType: 'custom_backend',
      expectedUsers: 250_000,
      infrastructureControl: 'full',
      technicalExpertise: 'high',
      maintenancePreference: 'self_managed',
      scalabilityRequirement: 'high_custom',
      budgetCategory: 'high',
      securityRequirements: 'strict_custom',
    });
    assert.equal(result.engineType, 'deterministic_rule_based');
    assert.equal(result.recommendedModel, 'IaaS');
    assert.equal(result.whyNotSelected.length, 2);
    assert.ok(result.ruleBreakdown.length === 8);
  });

  it('recommends PaaS for standard web app with moderate control and automatic scaling', () => {
    const result = recommendServiceModel({
      applicationType: 'web_app',
      expectedUsers: 20_000,
      infrastructureControl: 'moderate',
      technicalExpertise: 'medium',
      maintenancePreference: 'shared',
      scalabilityRequirement: 'automatic',
      budgetCategory: 'medium',
      securityRequirements: 'standard_compliant',
    });
    assert.equal(result.recommendedModel, 'PaaS');
    assert.ok(result.scores.PaaS > result.scores.IaaS);
    assert.ok(result.scores.PaaS > result.scores.SaaS);
  });

  it('recommends SaaS for productivity/CMS with minimal control and low technical expertise', () => {
    const result = recommendServiceModel({
      applicationType: 'cms_or_productivity',
      expectedUsers: 400,
      infrastructureControl: 'minimal',
      technicalExpertise: 'low',
      maintenancePreference: 'fully_managed',
      scalabilityRequirement: 'standard',
      budgetCategory: 'low',
      securityRequirements: 'basic',
    });
    assert.equal(result.recommendedModel, 'SaaS');
    assert.ok(result.confidenceGap > 0);
  });

  it('recommends Public Cloud for agile startup with elastic scale and low budget', () => {
    const result = recommendDeploymentModel({
      securityNeeds: 'low',
      budget: 'low',
      dataSensitivity: 'public',
      infrastructureControl: 'minimal',
      scalability: 'elastic',
      organizationalRequirements: 'startup_agile',
    });
    assert.equal(result.recommendedModel, 'Public Cloud');
    assert.equal(result.whyNotSelected.length, 3);
  });

  it('recommends Private Cloud for critical security, regulated data, full control, high budget', () => {
    const result = recommendDeploymentModel({
      securityNeeds: 'critical',
      budget: 'high',
      dataSensitivity: 'regulated',
      infrastructureControl: 'full',
      scalability: 'low',
      organizationalRequirements: 'standard_business',
    });
    assert.equal(result.recommendedModel, 'Private Cloud');
  });

  it('recommends Hybrid Cloud for enterprise legacy with confidential data and high scalability', () => {
    const result = recommendDeploymentModel({
      securityNeeds: 'high',
      budget: 'medium',
      dataSensitivity: 'confidential',
      infrastructureControl: 'moderate',
      scalability: 'high',
      organizationalRequirements: 'enterprise_legacy',
    });
    assert.equal(result.recommendedModel, 'Hybrid Cloud');
  });

  it('recommends Community Cloud for consortium / government research organizations', () => {
    const result = recommendDeploymentModel({
      securityNeeds: 'high',
      budget: 'medium',
      dataSensitivity: 'regulated',
      infrastructureControl: 'moderate',
      scalability: 'moderate',
      organizationalRequirements: 'consortium_shared',
    });
    assert.equal(result.recommendedModel, 'Community Cloud');
  });
});
