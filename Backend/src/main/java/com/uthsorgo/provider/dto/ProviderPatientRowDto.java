package com.uthsorgo.provider.dto;

import java.time.LocalDate;
import java.util.UUID;

/**
 * Patient row information for provider's patient list view.
 */
public class ProviderPatientRowDto {

    private UUID patientId;
    private String patientName;
    private Integer ageYears;
    private String gender;
    private String phone;
    private String email;
    private LocalDate lastVisitDate; // date part from latest completed appointment
    private String lastVisitStatus;  // should be COMPLETED
    private boolean active;

    public ProviderPatientRowDto() {}

    public UUID getPatientId() { return patientId; }
    public void setPatientId(UUID patientId) { this.patientId = patientId; }

    public String getPatientName() { return patientName; }
    public void setPatientName(String patientName) { this.patientName = patientName; }

    public Integer getAgeYears() { return ageYears; }
    public void setAgeYears(Integer ageYears) { this.ageYears = ageYears; }

    public String getGender() { return gender; }
    public void setGender(String gender) { this.gender = gender; }

    public String getPhone() { return phone; }
    public void setPhone(String phone) { this.phone = phone; }

    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }

    public LocalDate getLastVisitDate() { return lastVisitDate; }
    public void setLastVisitDate(LocalDate lastVisitDate) { this.lastVisitDate = lastVisitDate; }

    public String getLastVisitStatus() { return lastVisitStatus; }
    public void setLastVisitStatus(String lastVisitStatus) { this.lastVisitStatus = lastVisitStatus; }

    public boolean isActive() { return active; }
    public void setActive(boolean active) { this.active = active; }
}


