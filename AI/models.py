from dataclasses import dataclass
from enum import Enum
from typing import Any, Dict, List, Optional

from pydantic import BaseModel, Field, HttpUrl


class QueryType(str, Enum):
    SYMPTOM_TO_DRUG = "symptom_to_drug"
    DRUG_INFO = "drug_info"
    SIDE_EFFECTS = "side_effects"
    DRUG_INTERACTIONS = "drug_interactions"
    GENERAL_MEDICAL = "general_medical"


class MedicalQuery(BaseModel):
    query: str = Field(..., description="The medical query or symptoms")
    query_type: QueryType = Field(default=QueryType.GENERAL_MEDICAL)
    patient_age: Optional[int] = Field(None, ge=0, le=150)
    patient_gender: Optional[str] = Field(None, pattern="^(male|female|other)$")
    existing_conditions: Optional[List[str]] = Field(default_factory=list)
    current_medications: Optional[List[str]] = Field(default_factory=list)
    include_web_search: bool = Field(default=True)
    max_results: int = Field(default=10, ge=1, le=50)


class DrugInfo(BaseModel):
    name: str
    generic_name: Optional[str] = None
    brand_names: List[str] = Field(default_factory=list)
    description: str
    ids: Dict[str, Optional[str]] = Field(default_factory=dict)
    citations: List[Dict[str, Any]] = Field(default_factory=list)
    indications: List[str] = Field(default_factory=list)
    contraindications: List[str] = Field(default_factory=list)
    side_effects: List[str] = Field(default_factory=list)
    interactions: List[str] = Field(default_factory=list)
    dosage_info: Optional[str] = None
    source: str


class WebLink(BaseModel):
    title: Optional[str] = None
    url: HttpUrl
    source: Optional[str] = None


class APIResponse(BaseModel):
    drugs: List[DrugInfo]
    links: List[WebLink] = Field(default_factory=list)


class TriageQuery(BaseModel):
    symptoms: str = Field(..., description="Primary symptoms in plain text")


class TriageResponse(BaseModel):
    department: str
    first_aid: str
    links: List[WebLink] = []


class MultimodalAnalysisRequest(BaseModel):
    text: Optional[str] = Field(None, description="Optional clinical context or question")
    image_urls: List[HttpUrl] = Field(default_factory=list, description="Up to 5 image URLs")


class MultimodalAnalysisResponse(BaseModel):
    findings: str
    risks: List[str] = Field(default_factory=list)
    recommendations: List[str] = Field(default_factory=list)
    citations: List[WebLink] = Field(default_factory=list)


class MedImageUnderstandRequest(BaseModel):
    image_url: HttpUrl


class MedImageUnderstandResponse(BaseModel):
    name: Optional[str] = None
    identified_text: Optional[str] = None
    purpose: Optional[str] = None
    active_ingredients: List[str] = Field(default_factory=list)
    safety_notes: List[str] = Field(default_factory=list)
    links: List[WebLink] = Field(default_factory=list)


@dataclass
class GraphState:
    query: str
    query_type: QueryType
    patient_info: Dict[str, Any]
    processed_query: str = ""
    fda_results: Optional[List[Dict]] = None
    rxnorm_results: Optional[List[Dict]] = None
    pubmed_results: Optional[List[Dict]] = None
    web_results: Optional[List[Dict]] = None
    final_drugs: Optional[List[DrugInfo]] = None
    confidence_score: float = 0.0
    sources: Optional[List[str]] = None
    error_messages: Optional[List[str]] = None


# Drug interactions
class InteractionItem(BaseModel):
    drug_a: str
    drug_b: str
    severity: Optional[str] = None
    description: Optional[str] = None
    sources: List[WebLink] = Field(default_factory=list)


class DrugInteractionResponse(BaseModel):
    interactions: List[InteractionItem] = Field(default_factory=list)


# Drug info detail
class DrugLabelSections(BaseModel):
    indications: Optional[str] = None
    contraindications: Optional[str] = None
    warnings: Optional[str] = None
    dosage_and_administration: Optional[str] = None


class DrugInfoDetail(BaseModel):
    rxcui: Optional[str] = None
    name: Optional[str] = None
    brand_names: List[str] = Field(default_factory=list)
    active_ingredients: List[str] = Field(default_factory=list)
    label: DrugLabelSections = Field(default_factory=DrugLabelSections)
    citations: List[WebLink] = Field(default_factory=list)


# Case analysis
class CaseAnalysisRequest(BaseModel):
    symptoms: str
    history: Optional[str] = None
    medications: List[str] = Field(default_factory=list)
    allergies: List[str] = Field(default_factory=list)


class CaseRecommendation(BaseModel):
    drug: str
    rationale: str
    risk_flags: List[str] = Field(default_factory=list)
    citations: List[WebLink] = Field(default_factory=list)


class CaseAnalysisResponse(BaseModel):
    department: Optional[str] = None
    recommendations: List[CaseRecommendation] = Field(default_factory=list)


# Local catalog models
class CatalogGeneric(BaseModel):
    name: str
    monograph_url: Optional[HttpUrl] = None
    drug_class: Optional[str] = None
    indication: Optional[str] = None
    details: Dict[str, Optional[str]] = Field(default_factory=dict)


class CatalogMedicine(BaseModel):
    brand_name: str
    generic_name: Optional[str] = None
    type: Optional[str] = None  # allopathic|herbal
    strength: Optional[str] = None
    manufacturer: Optional[str] = None
    package_container: Optional[str] = None  # unit price + pack info raw
    package_size: Optional[str] = None
    unit_price: Optional[str] = None
    generic: Optional[CatalogGeneric] = None


class CatalogSearchResponse(BaseModel):
    query: str
    count: int
    items: List[CatalogMedicine] = Field(default_factory=list)


class CatalogAlphabetBucket(BaseModel):
    letter: str
    count: int
    items: List[CatalogMedicine] = Field(default_factory=list)


class CatalogAlphabetResponse(BaseModel):
    buckets: List[CatalogAlphabetBucket] = Field(default_factory=list)


